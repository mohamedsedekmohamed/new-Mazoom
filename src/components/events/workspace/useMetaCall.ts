"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { metaCallErrorMessage, metaCallService } from "@/services/metaCall.service";
import { readMetaCallEvent, subscribeMetaCallEvents, type MetaCallEvent } from "@/components/events/workspace/metaCallEvents";

/**
 * Outgoing WhatsApp call from the browser (backend doc, steps 3–5):
 * microphone → RTCPeerConnection + SDP offer (after ICE gathering, 2s at most) → POST connect →
 * apply Meta's SDP answer when the backend forwards it → POST action=terminate on hang-up.
 */

export type MetaCallPhase = "idle" | "preparing" | "calling" | "connected" | "ended";

export interface MetaCallState {
  phase: MetaCallPhase;
  callId: string | null;
  muted: boolean;
  endReason?: string;
  failed?: boolean;
  connectedAt?: number;
  endedAt?: number;
}

export const ICE_GATHER_MS = 2_000;
export const NO_ANSWER_MS = 60_000;
const ICE_SERVERS: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
export const MIC_ERROR = "تعذر الوصول إلى الميكروفون، اسمح للمتصفح باستخدام الميكروفون ثم حاول مرة أخرى";

function waitForIceGathering(pc: RTCPeerConnection, ms: number): Promise<void> {
  if (pc.iceGatheringState === "complete") return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", onChange);
      resolve();
    };
    const onChange = () => {
      if (pc.iceGatheringState === "complete") done();
    };
    const timer = setTimeout(done, ms);
    pc.addEventListener("icegatheringstatechange", onChange);
  });
}

export function useMetaCall() {
  const [state, setState] = useState<MetaCallState>({ phase: "idle", callId: null, muted: false });

  const activeRef = useRef(false);
  const connectedRef = useRef(false);
  const attemptRef = useRef(0);
  const ctxRef = useRef<{ phone: string; phoneNumerId: string | number } | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const remoteRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const callIdRef = useRef<string | null>(null);
  const pendingRef = useRef<MetaCallEvent[]>([]);
  const noAnswerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  /** Plays the other side once both the <audio> and the remote stream exist */
  const attachAudio = useCallback((el: HTMLAudioElement | null) => {
    audioRef.current = el;
    if (el && remoteRef.current && el.srcObject !== remoteRef.current) {
      el.srcObject = remoteRef.current;
      void el.play()?.catch(() => {});
    }
  }, []);

  const release = useCallback(() => {
    if (noAnswerRef.current) clearTimeout(noAnswerRef.current);
    noAnswerRef.current = null;
    unsubRef.current?.();
    unsubRef.current = null;
    if (pcRef.current) {
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
    }
    pcRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    remoteRef.current = null;
    if (audioRef.current) audioRef.current.srcObject = null;
  }, []);

  /** Ends the call once: frees the mic and connection; tells Meta when we are the side hanging up */
  const finish = useCallback(
    (reason: string, opts: { failed?: boolean; notifyMeta?: boolean } = {}) => {
      if (!activeRef.current) return;
      activeRef.current = false;
      const callId = callIdRef.current;
      const ctx = ctxRef.current;
      release();
      setState((s) => ({ ...s, phase: "ended", endReason: reason, failed: Boolean(opts.failed), endedAt: Date.now() }));
      if (opts.notifyMeta && callId && ctx) {
        metaCallService
          .action({ phoneNumerId: ctx.phoneNumerId, callId, action: "terminate" })
          .catch((err) => toast.error(metaCallErrorMessage(err, "تعذر إبلاغ واتساب بإنهاء المكالمة")));
      }
    },
    [release]
  );

  const markConnected = useCallback(() => {
    if (!activeRef.current || connectedRef.current) return;
    connectedRef.current = true;
    if (noAnswerRef.current) clearTimeout(noAnswerRef.current);
    noAnswerRef.current = null;
    setState((s) => ({ ...s, phase: "connected", connectedAt: Date.now() }));
  }, []);

  const handleEvent = useCallback(
    async (e: MetaCallEvent) => {
      if (!activeRef.current) return;
      // The answer can beat the connect reply: keep it until we know our call id
      if (!callIdRef.current) {
        pendingRef.current.push(e);
        return;
      }
      const id = e.call_id ?? e.id;
      if (id && id !== callIdRef.current) return; // someone else's call
      const signal = readMetaCallEvent(e);
      if (signal.kind === "answer") {
        const pc = pcRef.current;
        if (!pc || pc.signalingState !== "have-local-offer") return;
        try {
          await pc.setRemoteDescription({ type: "answer", sdp: signal.sdp });
        } catch {
          finish("تعذر تشغيل صوت المكالمة", { failed: true, notifyMeta: true });
        }
      } else if (signal.kind === "accepted") {
        markConnected();
      } else if (signal.kind === "ended") {
        finish(signal.reason);
      }
    },
    [finish, markConnected]
  );

  const start = useCallback(
    async (phone: string, phoneNumerId: string | number) => {
      if (activeRef.current) return;
      activeRef.current = true;
      connectedRef.current = false;
      const attempt = ++attemptRef.current;
      const alive = () => attemptRef.current === attempt && activeRef.current;
      ctxRef.current = { phone, phoneNumerId };
      callIdRef.current = null;
      pendingRef.current = [];
      setState({ phase: "preparing", callId: null, muted: false });

      let stream: MediaStream;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no microphone API");
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        if (alive()) finish(MIC_ERROR, { failed: true });
        return;
      }
      if (!alive()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      // Listen before calling connect so an early answer isn't missed
      unsubRef.current = subscribeMetaCallEvents((e) => void handleEvent(e));

      try {
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        pcRef.current = pc;
        stream.getTracks().forEach((t) => pc.addTrack(t, stream));
        pc.ontrack = (ev) => {
          const remote = ev.streams[0] ?? new MediaStream([ev.track]);
          remoteRef.current = remote;
          attachAudio(audioRef.current);
        };
        pc.onconnectionstatechange = () => {
          if (pcRef.current !== pc) return;
          if (pc.connectionState === "connected") markConnected();
          else if (pc.connectionState === "failed") finish("انقطع الاتصال بالمكالمة", { failed: true, notifyMeta: true });
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await waitForIceGathering(pc, ICE_GATHER_MS);
        if (!alive()) return;
        const sdp = pc.localDescription?.sdp;
        if (!sdp) throw new Error("no local SDP");

        const { callId } = await metaCallService.connect(phone, phoneNumerId, sdp);
        if (!alive()) {
          // Hung up while Meta was placing the call: end it there too
          if (callId) void metaCallService.action({ phoneNumerId, callId, action: "terminate" }).catch(() => {});
          return;
        }
        callIdRef.current = callId;
        setState((s) => ({ ...s, phase: "calling", callId }));
        noAnswerRef.current = setTimeout(() => {
          if (!connectedRef.current) finish("لم يتم الرد على المكالمة", { notifyMeta: true });
        }, NO_ANSWER_MS);

        const early = pendingRef.current;
        pendingRef.current = [];
        for (const e of early) await handleEvent(e);
      } catch (err) {
        if (alive()) finish(metaCallErrorMessage(err, "تعذر بدء المكالمة"), { failed: true });
      }
    },
    [attachAudio, finish, handleEvent, markConnected]
  );

  const hangUp = useCallback(() => finish("تم إنهاء المكالمة", { notifyMeta: true }), [finish]);

  const toggleMute = useCallback(() => {
    const tracks = streamRef.current?.getAudioTracks() ?? [];
    if (!tracks.length) return;
    const muted = tracks[0]!.enabled;
    tracks.forEach((t) => (t.enabled = !muted));
    setState((s) => ({ ...s, muted }));
  }, []);

  /** Back to idle after the window is closed */
  const reset = useCallback(() => {
    if (activeRef.current) return;
    setState({ phase: "idle", callId: null, muted: false });
  }, []);

  // Leaving the page (or switching guest) mid-call hangs up
  useEffect(() => () => finish("", { notifyMeta: true }), [finish]);

  return { state, start, hangUp, toggleMute, reset, audioRef: attachAudio };
}
