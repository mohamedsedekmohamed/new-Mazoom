import type { WaChat, WaMessage } from "@/services/waWeb.service";

/** Socket.IO payloads of the WhatsApp Web service (room: join_session <session_key>) */
export interface WaMessagesUpsert {
  sessionId?: string;
  type?: "notify" | "append" | string;
  messages?: WaMessage[];
}
export interface WaChatsUpsert {
  sessionId?: string;
  chats?: WaChat[];
}
export interface WaMessagesUpdate {
  sessionId?: string;
  updates?: Array<{ message_id?: string; status?: string }>;
}
export interface WaConnectionUpdate {
  sessionId?: string;
  state?: string;
  phone?: string | null;
  name?: string | null;
}

/** An event is for this page's session (events without a sessionId are kept, as before) */
export const isForSession = (payload: { sessionId?: string } | null | undefined, sessionKey: string) =>
  Boolean(payload) && (payload!.sessionId === undefined || payload!.sessionId === sessionKey);

/** Socket / send replies may carry `timestamp` (seconds) instead of message_timestamp */
export function normalizeWaMessage(m: WaMessage): WaMessage {
  if (m.message_timestamp || typeof m.timestamp !== "number") return m;
  return { ...m, message_timestamp: new Date(m.timestamp * 1000).toISOString() };
}

const messageKey = (m: WaMessage) => String(m.message_id ?? m.id);
const time = (iso?: string | null) => (iso ? Date.parse(iso) || 0 : 0);

/**
 * Adds or updates messages by message_id, oldest first. A later copy without media_url
 * never wipes a link already shown (the same rule the backend now applies).
 */
export function upsertWaMessages(list: WaMessage[], incoming: WaMessage[]): WaMessage[] {
  const byKey = new Map(list.map((m) => [messageKey(m), m] as const));
  for (const raw of incoming) {
    const m = normalizeWaMessage(raw);
    const key = messageKey(m);
    const prev = byKey.get(key);
    byKey.set(key, prev ? { ...prev, ...m, media_url: m.media_url || prev.media_url, id: prev.id ?? m.id } : m);
  }
  return [...byKey.values()].sort((a, b) => time(a.message_timestamp) - time(b.message_timestamp));
}

/** Adds or updates chats by jid; the most recent conversation first */
export function upsertWaChats(list: WaChat[], incoming: WaChat[]): WaChat[] {
  const byJid = new Map(list.map((c) => [c.jid, c] as const));
  for (const c of incoming) {
    if (!c?.jid) continue;
    byJid.set(c.jid, { ...byJid.get(c.jid), ...c });
  }
  return [...byJid.values()].sort((a, b) => time(b.last_message_at) - time(a.last_message_at));
}

/** Ticks: pending → sent → delivered → read (or failed) */
export function applyWaStatusUpdates(list: WaMessage[], updates: WaMessagesUpdate["updates"]): WaMessage[] {
  const next = new Map((updates ?? []).filter((u) => u.message_id && u.status).map((u) => [u.message_id!, u.status!] as const));
  if (!next.size) return list;
  let changed = false;
  const out = list.map((m) => {
    const status = m.message_id ? next.get(m.message_id) : undefined;
    if (!status || status === m.status) return m;
    changed = true;
    return { ...m, status };
  });
  return changed ? out : list;
}
