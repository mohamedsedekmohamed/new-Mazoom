"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import type { WaChat, WaMessage } from "@/services/waWeb.service";

const SOUND_PREF_KEY = "wa_web_alert_sound";
/** Above this many chats at once (e.g. after a history sync) one summary alert is shown instead */
const MAX_SEPARATE_ALERTS = 3;

const PLACEHOLDER_LABELS: Record<string, string> = {
  audio: "🎤 رسالة صوتية",
  ptt: "🎤 رسالة صوتية",
  voice: "🎤 رسالة صوتية",
  image: "📷 صورة",
  video: "🎬 فيديو",
  document: "📎 مستند",
  sticker: "ملصق",
  location: "📍 موقع",
  contact: "👤 جهة اتصال",
};

/** Text to show for a message: "[audio]"-style placeholders become a label, long text is cut */
export function waPreviewText(body?: string | null, type?: string | null): string {
  const text = body?.trim() ?? "";
  const placeholder = /^\[([a-z_]+)\]$/i.exec(text)?.[1]?.toLowerCase();
  if (text && !placeholder) return text.length > 120 ? `${text.slice(0, 117)}…` : text;
  return PLACEHOLDER_LABELS[placeholder ?? (type ?? "").toLowerCase()] ?? "رسالة جديدة";
}

/** Chats whose unread count went up since the previous list: each got a new incoming message */
export function findChatsWithNewMessages(prevUnread: ReadonlyMap<string, number>, next: readonly WaChat[]): WaChat[] {
  return next.filter((c) => (c.unread_count ?? 0) > (prevUnread.get(c.jid) ?? 0));
}

const messageKey = (m: WaMessage) => String(m.message_id ?? m.id);
const isMine = (m: WaMessage) => m.from_me === true || Number(m.from_me) === 1;

/** Messages that weren't in the previous list and were sent by the other side */
export function findNewIncomingMessages(prevIds: ReadonlySet<string>, next: readonly WaMessage[]): WaMessage[] {
  return next.filter((m) => !prevIds.has(messageKey(m)) && !isMine(m));
}

// ---- Preferences shared by every component on the page (sound on/off, browser permission) ----

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const emitChange = () => listeners.forEach((l) => l());

/** Used when localStorage is blocked (private mode): the choice then lasts until the page is closed */
let soundOnFallback = true;
const readSoundOn = () => {
  try {
    return localStorage.getItem(SOUND_PREF_KEY) !== "0";
  } catch {
    return soundOnFallback;
  }
};

export type WaNotificationPermission = NotificationPermission | "unsupported";
const readPermission = (): WaNotificationPermission =>
  typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported";

// ---- Sound: two short soft tones made with Web Audio (no file to load) ----

let audioCtx: AudioContext | null = null;

/** Browsers only let a page play sound after the user has clicked or typed on it, so the context is created then */
function unlockAudio() {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try {
    audioCtx ??= new Ctx();
    void audioCtx.resume().catch(() => undefined);
  } catch {
    audioCtx = null;
  }
}

function playAlertSound() {
  const ctx = audioCtx;
  if (!ctx) return;
  try {
    void ctx.resume().catch(() => undefined);
    const now = ctx.currentTime;
    for (const [freq, offset] of [
      [880, 0],
      [1320, 0.13],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.2, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    }
  } catch {
    // no sound is better than a broken page
  }
}

interface Alert {
  jid: string;
  title: string;
  body: string;
}

/** The user isn't looking at the page: another tab, a minimised window or another app in front */
const isAway = () => document.visibilityState === "hidden" || !document.hasFocus();

function showBrowserNotification(alert: Alert, onClick: () => void): boolean {
  try {
    const n = new Notification(alert.title, { body: alert.body, tag: `wa-web-${alert.jid}`, icon: "/icons.jpeg" });
    n.onclick = () => {
      window.focus();
      onClick();
      n.close();
    };
    return true;
  } catch {
    // e.g. Android Chrome only allows notifications from a service worker
    return false;
  }
}

interface Params {
  sessionKey: string;
  /** The chats list as last fetched (undefined while loading) */
  chats: WaChat[] | undefined;
  activeJid: string | null;
  activeTitle: string;
  /** Messages of the open chat as last fetched (undefined while loading) */
  activeMessages: WaMessage[] | undefined;
  onOpenChat: (jid: string) => void;
}

/**
 * Alerts for new incoming WhatsApp messages: a sound, a toast on the page that opens the chat,
 * and a browser notification when the user isn't looking at the page. Works the same whether
 * the lists were refreshed by the realtime socket or by polling.
 */
export function useWaNewMessageAlerts({ sessionKey, chats, activeJid, activeTitle, activeMessages, onOpenChat }: Params) {
  const soundOn = useSyncExternalStore(subscribe, readSoundOn, () => true);
  const permission = useSyncExternalStore(subscribe, readPermission, () => "unsupported" as const);

  const openChatRef = useRef(onOpenChat);
  const soundOnRef = useRef(soundOn);
  useEffect(() => {
    openChatRef.current = onOpenChat;
    soundOnRef.current = soundOn;
  });

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const notify = useCallback((alerts: Alert[]) => {
    if (alerts.length === 0) return;
    if (soundOnRef.current) playAlertSound();

    const open = (jid: string) => openChatRef.current(jid);
    const many = alerts.length > MAX_SEPARATE_ALERTS;
    const summary: Alert = { jid: "many", title: "واتساب", body: `رسائل جديدة في ${alerts.length} محادثات` };

    if (isAway() && readPermission() === "granted") {
      const shown = many
        ? showBrowserNotification(summary, () => undefined)
        : alerts.every((a) => showBrowserNotification(a, () => open(a.jid)));
      if (shown) return;
    }

    if (many) {
      toast(`💬 ${summary.body}`, { id: "wa-web-many" });
      return;
    }
    for (const a of alerts) {
      toast(
        (t) => (
          <button
            type="button"
            onClick={() => {
              toast.dismiss(t.id);
              open(a.jid);
            }}
            className="flex min-w-0 max-w-xs cursor-pointer flex-col items-start text-start"
          >
            <span className="text-sm font-bold">💬 {a.title}</span>
            <span className="w-full truncate text-xs text-slate-500">{a.body}</span>
          </button>
        ),
        { id: `wa-web-${a.jid}`, duration: 6000 }
      );
    }
  }, []);

  // Other chats: a higher unread count means a new incoming message
  const chatSnapshot = useRef<{ session: string; unread: Map<string, number> } | null>(null);
  useEffect(() => {
    if (!chats) return;
    const prev = chatSnapshot.current;
    chatSnapshot.current = { session: sessionKey, unread: new Map(chats.map((c) => [c.jid, c.unread_count ?? 0])) };
    // The first list of a session is the starting point: nothing in it is "new"
    if (!prev || prev.session !== sessionKey) return;
    notify(
      findChatsWithNewMessages(prev.unread, chats)
        .filter((c) => c.jid !== activeJid) // the open chat is handled from its messages below
        .map((c) => ({ jid: c.jid, title: c.name || c.phone || c.jid.split("@")[0] || c.jid, body: waPreviewText(c.last_message) }))
    );
  }, [chats, sessionKey, activeJid, notify]);

  // The open chat: alert only when the user isn't looking at it
  const messageSnapshot = useRef<{ key: string; ids: Set<string> } | null>(null);
  useEffect(() => {
    if (!activeJid || !activeMessages) return;
    const key = `${sessionKey}|${activeJid}`;
    const prev = messageSnapshot.current;
    messageSnapshot.current = { key, ids: new Set(activeMessages.map(messageKey)) };
    if (!prev || prev.key !== key || !isAway()) return;
    const latest = findNewIncomingMessages(prev.ids, activeMessages).at(-1);
    if (latest) notify([{ jid: activeJid, title: activeTitle, body: waPreviewText(latest.body, latest.message_type) }]);
  }, [activeMessages, activeJid, activeTitle, sessionKey, notify]);

  const toggleSound = useCallback(() => {
    const next = !readSoundOn();
    try {
      localStorage.setItem(SOUND_PREF_KEY, next ? "1" : "0");
    } catch {
      soundOnFallback = next;
    }
    emitChange();
    unlockAudio();
  }, []);

  const requestPermission = useCallback(async () => {
    if (readPermission() !== "default") return;
    try {
      await Notification.requestPermission();
    } finally {
      emitChange();
    }
  }, []);

  return { soundOn, toggleSound, permission, requestPermission };
}
