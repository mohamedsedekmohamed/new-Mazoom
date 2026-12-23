import { api } from "@/lib/axios";

/**
 * Public guest pages (no token): event chat, memories and voice greetings.
 * Field names follow the backend "Event Chat & Memories API" doc
 * (Api\CustomEvent\ChatController / MemoryController). Private invitations ("custom")
 * use their own endpoints with the same message/memory fields.
 */

export interface GuestEventInfo {
  id?: number;
  title?: string | null;
  name?: string | null;
  date?: string | null;
  time?: string | null;
  address?: string | null;
  image?: string | null;
  file?: string | null;
}

export interface GuestChatMessage {
  id: number | string;
  msg?: string | null;
  /** Full image URL or null */
  image?: string | null;
  is_read?: boolean | number;
  /** 1/true = sent by the event owner, 0/false = sent by the guest */
  user_sent?: boolean | number | string;
  date?: string | null;
  time?: string | null;
  voice?: string | null;
}

export interface GuestChatPayload {
  chat?: GuestChatMessage[];
  event?: GuestEventInfo | null;
  event_user?: { id: number; name?: string | null; code?: string | null } | null;
  /** Needed to send messages and for the realtime channel chat.{event_user_id} */
  event_user_id?: number;
  custom_event_user?: { id?: number; name?: string | null } | null;
}

export interface GuestMemory {
  id: number | string;
  image_url?: string | null;
  file?: string | null;
  date?: string | null;
  time?: string | null;
}

export interface GuestMemoriesPayload {
  memories?: GuestMemory[];
  event?: GuestEventInfo | null;
  /** Needed to upload new memories */
  event_user_id?: number;
  custom_user_id?: number | string;
}

export interface GuestVoiceMessage {
  id: number;
  voice: string;
}

/** GET /api/user/chat/voice_reply/{uu_id} — the voice reply to a guest's voice greeting */
export interface GuestVoiceReply {
  status?: boolean;
  has_reply?: boolean;
  voice?: {
    id: number;
    voice: string;
    /** Who recorded the reply ("user" in the doc's sample) */
    user_type?: string | null;
    created_at?: string | null;
  } | null;
  message?: string;
}

/** The backend limits a guest to 2 images in the event chat */
export const GUEST_CHAT_IMAGE_LIMIT = 2;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** QR codes carry a uu_id; invitation links carry the guest's 6-character code */
export const isQrUuid = (value: string) => UUID_RE.test(value);

/** 1/true/"1" → the event owner wrote it */
export const isFromEventOwner = (m: Pick<GuestChatMessage, "user_sent">) => m.user_sent === true || Number(m.user_sent) === 1;

/** Prefer the field the doc names; older payloads used `file` */
export const memoryImageUrl = (m: GuestMemory) => m.image_url || m.file || "";
export const eventImageUrl = (e?: GuestEventInfo | null) => {
  const url = e?.image || e?.file || "";
  return url.endsWith("/img/no-image.png") ? "" : url;
};

/** The backend answers in English for these business rules */
export function translateGuestApiError(message: string): string {
  if (/limit images/i.test(message)) return `وصلت للحد الأقصى للصور في المحادثة (${GUEST_CHAT_IMAGE_LIMIT})`;
  if (/must enter msg or image/i.test(message)) return "اكتب رسالة أو اختر صورة";
  if (/QR is expired/i.test(message)) return "رابط الذكريات غير صالح أو انتهت المناسبة";
  return message;
}

const enc = encodeURIComponent;

export const GUEST_PAGE_KEYS = {
  chat: (id: string, isCustom: boolean) => ["guest-chat", id, isCustom] as const,
  memories: (id: string, isCustom: boolean) => ["guest-memories", id, isCustom] as const,
  voices: (eventUserId: number) => ["guest-voices", eventUserId] as const,
  voiceReply: (uuId: string) => ["guest-voice-reply", uuId] as const,
};

export const guestPagesService = {
  /**
   * GET /api/user/chat/event_code_msgs/{code} → { chat, event, event_user, event_user_id }
   * Private invitations: GET /api/user/chat/custom_msgs/{code}
   */
  getChat: async (code: string, isCustom: boolean): Promise<GuestChatPayload> => {
    const path = isCustom ? `/api/user/chat/custom_msgs/${enc(code)}` : `/api/user/chat/event_code_msgs/${enc(code)}`;
    const { data } = await api.get<GuestChatPayload>(path);
    return data;
  },

  /**
   * POST /api/user/chat/event_user_send_event_msg (multipart) { event_user_id, msg?, image? } — msg or image required.
   * Private invitations: POST /api/user/chat/event_user_send_custom_msg { custom_user_id, msg?, image? }
   */
  sendChatMessage: async (params: { isCustom: boolean; userId: string | number; msg?: string; image?: File | null }) => {
    const fd = new FormData();
    fd.append(params.isCustom ? "custom_user_id" : "event_user_id", String(params.userId));
    if (params.msg) fd.append("msg", params.msg);
    if (params.image) fd.append("image", params.image);
    const path = params.isCustom ? "/api/user/chat/event_user_send_custom_msg" : "/api/user/chat/event_user_send_event_msg";
    await api.post(path, fd, { timeout: 0 });
  },

  /**
   * Memories by the guest's code: GET /api/user/memories/event_code_memory/{code} (invitation page links),
   * or by the QR uu_id: GET /api/user/memories/memories/{uu_id} → { memories, event, event_user_id }.
   * Private invitations: GET /api/user/memories/custom_memories/{code}
   */
  getMemories: async (id: string, isCustom: boolean): Promise<GuestMemoriesPayload> => {
    const path = isCustom
      ? `/api/user/memories/custom_memories/${enc(id)}`
      : isQrUuid(id)
        ? `/api/user/memories/memories/${enc(id)}`
        : `/api/user/memories/event_code_memory/${enc(id)}`;
    const { data } = await api.get<GuestMemoriesPayload>(path);
    return data;
  },

  /**
   * POST /api/user/memories/send_memories (multipart) { event_user_id, images[] } — images only.
   * Private invitations: POST /api/user/memories/send_custom_memories { custom_user_id, images[i] }
   */
  sendMemories: async (params: { isCustom: boolean; userId: string | number; images: File[] }) => {
    const fd = new FormData();
    params.images.forEach((file, i) => fd.append(params.isCustom ? `images[${i}]` : "images[]", file));
    fd.append(params.isCustom ? "custom_user_id" : "event_user_id", String(params.userId));
    const path = params.isCustom ? "/api/user/memories/send_custom_memories" : "/api/user/memories/send_memories";
    // Several photos from a phone can take a while: no 30s cut-off
    await api.post(path, fd, { timeout: 0 });
  },

  /** GET /api/user/chat/voice_msgs/{event_user_id} → { event_voice: { data: [{ id, voice }] } } (15 per page) */
  getVoiceMessages: async (eventUserId: number): Promise<GuestVoiceMessage[]> => {
    const { data } = await api.get<{ event_voice?: { data?: GuestVoiceMessage[] } }>(`/api/user/chat/voice_msgs/${eventUserId}`);
    return data.event_voice?.data ?? [];
  },

  /** GET /api/user/chat/voice_reply/{uu_id} → { status, has_reply, voice: { id, voice, user_type, created_at } } */
  getVoiceReply: async (uuId: string): Promise<GuestVoiceReply> => {
    const { data } = await api.get<GuestVoiceReply>(`/api/user/chat/voice_reply/${enc(uuId)}`);
    return data;
  },
};
