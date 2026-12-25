"use client";

import { getEcho } from "@/lib/echo";

/**
 * How the backend forwards Meta's `calls` webhook to the browser.
 * Meta sends the business-initiated call's SDP answer (and the call's statuses / its end) only to the backend
 * webhook, so the backend has to broadcast it here. The backend doc doesn't name a channel yet — these two
 * constants are what we proposed to it; change them here once it confirms what it broadcasts.
 *
 * Expected payload: { call_id, event: "connect" | "terminate" | "status", status?, session?: { sdp_type: "answer", sdp } }
 */
export const META_CALL_CHANNEL = "whatsapp-call"; // private channel, authorised by POST /api/broadcasting/auth
export const META_CALL_EVENT = ".whatsapp_call_event";

export interface MetaCallEvent {
  call_id?: string;
  id?: string;
  event?: string;
  status?: string;
  session?: { sdp_type?: string; sdp?: string } | null;
}

export type MetaCallSignal =
  | { kind: "answer"; sdp: string }
  | { kind: "accepted" }
  | { kind: "ended"; reason: string }
  | { kind: "other" };

const ENDED_REASONS: Record<string, string> = {
  REJECTED: "رفض العميل المكالمة",
  FAILED: "فشلت المكالمة",
  COMPLETED: "انتهت المكالمة",
  TERMINATED: "انتهت المكالمة",
  ENDED: "انتهت المكالمة",
};

export function readMetaCallEvent(e: MetaCallEvent): MetaCallSignal {
  const sdpType = (e.session?.sdp_type ?? "answer").toLowerCase();
  if (e.session?.sdp && sdpType === "answer") return { kind: "answer", sdp: e.session.sdp };
  const event = (e.event ?? "").toLowerCase();
  const status = (e.status ?? "").toUpperCase();
  if (ENDED_REASONS[status]) return { kind: "ended", reason: ENDED_REASONS[status] };
  if (event === "terminate") return { kind: "ended", reason: "انتهت المكالمة" };
  if (status === "ACCEPTED") return { kind: "accepted" };
  return { kind: "other" };
}

/** Listens for call events until the returned function is called */
export function subscribeMetaCallEvents(onEvent: (e: MetaCallEvent) => void): () => void {
  let stopped = false;
  let leave: (() => void) | null = null;
  getEcho()
    .then((echo) => {
      if (stopped) return;
      const channel = echo.private(META_CALL_CHANNEL);
      channel.listen(META_CALL_EVENT, onEvent);
      leave = () => {
        channel.stopListening(META_CALL_EVENT, onEvent);
        echo.leave(META_CALL_CHANNEL);
      };
    })
    .catch(() => {
      // realtime unavailable: the call still starts; it ends by hang-up, no-answer timeout or a dropped connection
    });
  return () => {
    stopped = true;
    leave?.();
  };
}
