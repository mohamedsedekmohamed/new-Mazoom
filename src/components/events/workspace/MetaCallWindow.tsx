"use client";

import React, { useEffect, useId, useState } from "react";
import { Mic, MicOff, PhoneOff, X } from "lucide-react";
import { cn } from "@/utils/helpers";
import type { MetaCallState } from "@/components/events/workspace/useMetaCall";

const clock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

/** In-call window for a WhatsApp call — same look as the host-chat call window */
export const MetaCallWindow: React.FC<{
  state: MetaCallState;
  name?: string;
  phone: string;
  audioRef: (el: HTMLAudioElement | null) => void;
  onHangUp: () => void;
  onToggleMute: () => void;
  onClose: () => void;
}> = ({ state, name, phone, audioRef, onHangUp, onToggleMute, onClose }) => {
  const titleId = useId();
  const [now, setNow] = useState(() => Date.now());
  const connected = state.phase === "connected";
  const ended = state.phase === "ended";

  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [connected]);

  const status =
    state.phase === "preparing"
      ? "جاري تجهيز الميكروفون..."
      : state.phase === "calling"
        ? "جاري الاتصال عبر واتساب..."
        : connected
          ? clock(now - (state.connectedAt ?? now))
          : state.endReason || "انتهت المكالمة";
  const duration = ended && state.connectedAt && state.endedAt ? clock(state.endedAt - state.connectedAt) : null;
  const ctrl = "flex h-12 w-12 items-center justify-center rounded-full transition-colors cursor-pointer";

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" dir="rtl">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-slate-900 text-white shadow-2xl"
      >
        {/* The customer's voice */}
        <audio ref={audioRef} autoPlay className="hidden" />
        {ended && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 left-3 rounded-full p-2 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        )}
        <div className="flex flex-col items-center px-8 pt-10">
          <div
            className={cn(
              "flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/15 text-3xl font-black text-emerald-300",
              !connected && !ended && "animate-pulse"
            )}
          >
            {(name || "؟").charAt(0)}
          </div>
        </div>
        <div className="px-8 pb-8 pt-5 text-center">
          <p className="text-xs font-semibold text-emerald-300/80">مكالمة واتساب</p>
          <h3 id={titleId} className="mt-1 text-xl font-black">
            {name || phone}
          </h3>
          <p className="mt-1 text-xs text-white/50 tabular-nums" dir="ltr">
            {phone}
          </p>
          <p
            role="status"
            className={cn("mt-3 text-sm tabular-nums", ended && state.failed ? "font-semibold text-red-300" : "text-white/75")}
          >
            {status}
          </p>
          {duration && <p className="mt-1 text-xs text-white/50">مدة المكالمة {duration}</p>}

          <div className="mt-7 flex justify-center gap-4">
            {ended ? (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-white/10 px-8 py-3 text-sm font-bold hover:bg-white/20 cursor-pointer"
              >
                إغلاق
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleMute}
                  disabled={state.phase === "preparing"}
                  className={cn(ctrl, state.muted ? "bg-white text-slate-900" : "bg-white/10 hover:bg-white/20", "disabled:opacity-40")}
                  aria-label={state.muted ? "إلغاء كتم الميكروفون" : "كتم الميكروفون"}
                  aria-pressed={state.muted}
                >
                  {state.muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </button>
                <button type="button" onClick={onHangUp} className={cn(ctrl, "bg-red-500 hover:bg-red-600")} aria-label="إنهاء المكالمة">
                  <PhoneOff className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
