"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from "lucide-react";
import type { ICameraVideoTrack, IRemoteVideoTrack } from "agora-rtc-sdk-ng";
import axios from "axios";
import { agoraService } from "@/lib/agora";
import { playRingback, playRingtone } from "@/lib/callTones";
import { getEcho } from "@/lib/echo";
import { mediaService } from "@/services/media.service";
import type { CallEndReason, CallEvent, CallSessionPayload, CallType } from "@/types";
import { parseApiError } from "@/utils/apiError";
import { cn } from "@/utils/helpers";

export interface CallTarget {
  id: number;
  name?: string;
  mobile?: string;
}

interface ActiveCall {
  userId?: number;
  name?: string;
  mobile?: string;
  channelName: string;
  callType: CallType;
  status: "ringing" | "connected";
  localVideo: ICameraVideoTrack | null;
  remoteVideo: IRemoteVideoTrack | null;
}

const END_MESSAGES: Partial<Record<CallEvent["action"], string>> = {
  rejected: "تم رفض المكالمة",
  missed: "لم يتم الرد على المكالمة",
  busy: "المستخدم مشغول حالياً",
  cancelled: "تم إلغاء المكالمة",
  ended: "تم إنهاء المكالمة",
};

const RING_TIMEOUT_MS = 60_000; // backend RING_TIMEOUT_SECONDS = 60

/** Backend status codes from the call guide → clear Arabic messages */
function callErrorMessage(err: unknown, fallback: string): string {
  const status = axios.isAxiosError(err) ? err.response?.status : undefined;
  if (status === 409) return "المستخدم مشغول في مكالمة أخرى حالياً";
  if (status === 403) return "غير مسموح لك بالاتصال بهذا المستخدم (غير مرتبط بمناسباتك)";
  if (status === 404) return "انتهت المكالمة أو تم إلغاؤها";
  return parseApiError(err, fallback).message;
}

/**
 * Voice/video calls with event hosts (port of old EventHost.jsx call logic):
 * - listens on public channel "admin-user-chat" for ".user_call_event"
 * - starts calls via /call/start, joins incoming calls via /call/token, ends via /call/end
 * Returns startCall() and the call windows to render.
 */
export function useHostCalls() {
  const [incoming, setIncoming] = useState<CallEvent | null>(null);
  const [active, setActive] = useState<ActiveCall | null>(null);
  const [busy, setBusy] = useState(false);
  const activeRef = useRef<ActiveCall | null>(null);
  const ringTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** channel_names already shown/answered/rejected: ignore repeated "incoming" events */
  const handled = useRef<Set<string>>(new Set());

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const clearRing = () => {
    if (ringTimer.current) clearTimeout(ringTimer.current);
    ringTimer.current = null;
  };

  const patchActive = useCallback((channel: string, patch: Partial<ActiveCall>) => {
    setActive((curr) => (curr && curr.channelName === channel ? { ...curr, ...patch } : curr));
  }, []);

  const endCall = useCallback(async (reason?: CallEndReason) => {
    clearRing();
    const call = activeRef.current;
    if (call) {
      const r = reason ?? (call.status === "ringing" ? "cancelled" : "ended");
      await mediaService.endCall(call.channelName, r).catch(() => undefined);
    }
    await agoraService.leaveCall();
    setActive(null);
  }, []);

  const join = useCallback(
    (session: CallSessionPayload, channel: string, callType: CallType, onLeft: () => void) =>
      agoraService.joinCall({
        appId: session.app_id,
        channelName: channel,
        token: session.token,
        uid: session.uid ?? null,
        callType,
        onLocalVideo: (track) => patchActive(channel, { localVideo: track }),
        onRemoteVideo: (track) => patchActive(channel, { remoteVideo: track, status: "connected" }),
        onUserPublished: () => {
          clearRing();
          patchActive(channel, { status: "connected" });
        },
        onUserLeft: onLeft,
      }),
    [patchActive]
  );

  // Realtime call events
  useEffect(() => {
    let cancelled = false;
    let leave: (() => void) | null = null;

    getEcho()
      .then((echo) => {
        if (cancelled) return;
        echo.channel("admin-user-chat").listen(".user_call_event", (e: CallEvent) => {
          if (e.action === "incoming") {
            if (e.caller_role === "admin" || e.caller_role === "employee") return;
            if (activeRef.current?.channelName === e.channel_name) return;
            if (handled.current.has(e.channel_name)) return;
            handled.current.add(e.channel_name);
            setIncoming(e);
          } else if (e.action === "accepted") {
            // another admin/employee answered this customer: drop our incoming window
            setIncoming((curr) => (curr?.channel_name === e.channel_name ? null : curr));
            if (activeRef.current?.channelName === e.channel_name) clearRing();
            setActive((curr) => (curr && curr.channelName === e.channel_name ? { ...curr, status: "connected" } : curr));
          } else {
            setIncoming((curr) => (curr?.channel_name === e.channel_name ? null : curr));
            if (activeRef.current?.channelName === e.channel_name) {
              clearRing();
              void agoraService.leaveCall();
              setActive(null);
              toast(END_MESSAGES[e.action] ?? "تم إنهاء المكالمة");
            }
          }
        });
        leave = () => echo.leave("admin-user-chat");
      })
      .catch(() => {
        /* realtime unavailable: outgoing calls still work */
      });

    return () => {
      cancelled = true;
      clearRing();
      leave?.();
    };
  }, []);

  // Leave Agora if the page unmounts mid-call
  useEffect(
    () => () => {
      const call = activeRef.current;
      if (call) void mediaService.endCall(call.channelName, "ended").catch(() => undefined);
      void agoraService.leaveCall();
    },
    []
  );

  const startCall = useCallback(
    async (target: CallTarget, callType: CallType = "voice") => {
      if (busy || activeRef.current) return;
      setBusy(true);
      let started: string | null = null;
      try {
        const session = await mediaService.startCall(target.id, callType);
        if (!session.channel_name || !session.token || !session.app_id) throw new Error("استجابة بدء المكالمة غير مكتملة");
        started = session.channel_name;
        const channel = session.channel_name;
        const call: ActiveCall = {
          userId: target.id,
          name: target.name,
          mobile: target.mobile,
          channelName: channel,
          callType,
          status: "ringing",
          localVideo: null,
          remoteVideo: null,
        };
        activeRef.current = call;
        setActive(call);

        clearRing();
        ringTimer.current = setTimeout(() => {
          const curr = activeRef.current;
          if (curr?.channelName === channel && curr.status === "ringing") {
            toast("لم يتم الرد على المكالمة");
            void endCall("missed");
          }
        }, RING_TIMEOUT_MS);

        await join(session, channel, callType, () => {
          toast("انتهت المكالمة من الطرف الآخر");
          void endCall("ended");
        });
      } catch (err) {
        clearRing();
        // Started on the server but Agora failed (e.g. microphone blocked): cancel it
        if (started) void mediaService.endCall(started, "cancelled").catch(() => undefined);
        await agoraService.leaveCall();
        activeRef.current = null;
        setActive(null);
        toast.error(callErrorMessage(err, "فشل بدء المكالمة"));
      } finally {
        setBusy(false);
      }
    },
    [busy, endCall, join]
  );

  const acceptIncoming = async () => {
    const call = incoming;
    if (!call) return;
    setBusy(true);
    const callType = call.call_type ?? "voice";
    let gotToken = false;
    try {
      const session = await mediaService.getCallToken(call.channel_name);
      if (!session.token || !session.app_id) throw new Error("تعذر الحصول على بيانات الانضمام للمكالمة");
      gotToken = true;
      setIncoming(null);
      const next: ActiveCall = {
        userId: call.user_id,
        name: call.caller_name,
        channelName: call.channel_name,
        callType,
        status: "connected",
        localVideo: null,
        remoteVideo: null,
      };
      activeRef.current = next;
      setActive(next);
      await join(session, call.channel_name, callType, () => {
        toast("انتهت المكالمة");
        void endCall("ended");
      });
    } catch (err) {
      if (gotToken) void mediaService.endCall(call.channel_name, "ended").catch(() => undefined);
      await agoraService.leaveCall();
      activeRef.current = null;
      setIncoming(null);
      setActive(null);
      toast.error(callErrorMessage(err, "فشل قبول المكالمة"));
    } finally {
      setBusy(false);
    }
  };

  const rejectIncoming = async () => {
    const call = incoming;
    setIncoming(null);
    if (call) await mediaService.endCall(call.channel_name, "rejected").catch(() => undefined);
  };

  const ringingOut = active?.status === "ringing";
  useEffect(() => {
    if (!ringingOut) return;
    return playRingback();
  }, [ringingOut]);

  const incomingChannel = incoming?.channel_name;
  useEffect(() => {
    if (!incomingChannel) return;
    const stop = playRingtone();
    // customer side times out after 60s too; close the window if no event arrives
    const t = setTimeout(() => setIncoming((curr) => (curr?.channel_name === incomingChannel ? null : curr)), RING_TIMEOUT_MS);
    return () => {
      stop();
      clearTimeout(t);
    };
  }, [incomingChannel]);

  const callUi = (
    <>
      {incoming && <IncomingCallWindow call={incoming} busy={busy} onAccept={acceptIncoming} onReject={rejectIncoming} />}
      {active && <ActiveCallWindow call={active} onEnd={() => void endCall()} />}
    </>
  );

  return { startCall, inCall: Boolean(active) || busy, callUi };
}

const IncomingCallWindow: React.FC<{ call: CallEvent; busy: boolean; onAccept: () => void; onReject: () => void }> = ({
  call,
  busy,
  onAccept,
  onReject,
}) => {
  const isVideo = call.call_type === "video";
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" dir="rtl">
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-800 p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 animate-pulse">
          {isVideo ? <Video className="h-9 w-9" /> : <Phone className="h-9 w-9" />}
        </div>
        <p className="mt-5 text-sm text-slate-500">{isVideo ? "مكالمة فيديو واردة" : "مكالمة صوتية واردة"}</p>
        <h3 className="mt-1 text-xl font-black text-slate-900 dark:text-white">{call.caller_name || "صاحب المناسبة"}</h3>
        <div className="mt-8 flex justify-center gap-6">
          <button
            type="button"
            onClick={onReject}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 cursor-pointer"
            title="رفض"
          >
            <PhoneOff className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={onAccept}
            disabled={busy}
            className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white hover:bg-emerald-600 disabled:opacity-60 cursor-pointer"
            title="قبول"
          >
            <Phone className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

const ActiveCallWindow: React.FC<{ call: ActiveCall; onEnd: () => void }> = ({ call, onEnd }) => {
  const isVideo = call.callType === "video";
  const connected = call.status === "connected";
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const localRef = useRef<HTMLDivElement>(null);
  const remoteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [connected]);

  useEffect(() => {
    if (call.localVideo && localRef.current) call.localVideo.play(localRef.current);
  }, [call.localVideo]);

  useEffect(() => {
    if (call.remoteVideo && remoteRef.current) call.remoteVideo.play(remoteRef.current);
  }, [call.remoteVideo]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const ctrl = "flex h-12 w-12 items-center justify-center rounded-full transition-colors cursor-pointer";

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" dir="rtl">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-slate-900 text-white shadow-2xl">
        {isVideo ? (
          <div className="relative aspect-[3/4] bg-black">
            <div ref={remoteRef} className="absolute inset-0" />
            {!call.remoteVideo && (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-white/60">
                {connected ? "بانتظار فيديو الطرف الآخر..." : "جاري الاتصال..."}
              </div>
            )}
            <div ref={localRef} className="absolute bottom-3 left-3 h-36 w-24 overflow-hidden rounded-xl border border-white/20 bg-slate-800" />
          </div>
        ) : (
          <div className="flex flex-col items-center px-8 pt-10">
            <div className={cn("flex h-24 w-24 items-center justify-center rounded-full bg-white/10 text-3xl font-black", !connected && "animate-pulse")}>
              {(call.name || "؟").charAt(0)}
            </div>
          </div>
        )}
        <div className="px-8 pb-8 pt-5 text-center">
          <h3 className="text-xl font-black">{call.name || "صاحب المناسبة"}</h3>
          {call.mobile && (
            <p className="mt-1 text-xs text-white/50" dir="ltr">
              {call.mobile}
            </p>
          )}
          <p className="mt-2 text-sm text-white/70">{connected ? `${mm}:${ss}` : "جاري الرنين..."}</p>
          <div className="mt-7 flex justify-center gap-4">
            <button
              type="button"
              onClick={async () => setMuted(await agoraService.toggleMute())}
              className={cn(ctrl, muted ? "bg-white text-slate-900" : "bg-white/10 hover:bg-white/20")}
              title={muted ? "إلغاء الكتم" : "كتم"}
            >
              {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
            {isVideo && (
              <button
                type="button"
                onClick={async () => setVideoOff(await agoraService.toggleVideo())}
                className={cn(ctrl, videoOff ? "bg-white text-slate-900" : "bg-white/10 hover:bg-white/20")}
                title={videoOff ? "تشغيل الكاميرا" : "إيقاف الكاميرا"}
              >
                {videoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
              </button>
            )}
            <button type="button" onClick={onEnd} className={cn(ctrl, "bg-red-500 hover:bg-red-600")} title="إنهاء">
              <PhoneOff className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
