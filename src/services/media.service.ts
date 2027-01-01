import { api } from "@/lib/axios";
import { extractPaginated } from "@/utils/apiResponse";
import type {
  CallEndReason,
  CallSessionPayload,
  CallType,
  ChatMessage,
  ChatMessagesPage,
  ChatUserInfo,
  MemoryItem,
  PaginatedResponse,
} from "@/types";

export const MEDIA_KEYS = {
  memories: (eventId: string | number, isCustom = false, page = 1) =>
    ["media", "memories", { eventId: String(eventId), isCustom, page }] as const,
  conversations: ["chat", "conversations"] as const,
  messages: (userId: string | number) => ["chat", "messages", String(userId)] as const,
};

export interface WattsChatMessage {
  id?: number;
  phone?: string;
  message?: string | null;
  template_name?: string | null;
  /** 1 = sent by us (admin / template), 0 = reply from the guest */
  is_sent_by_me?: number | boolean;
  created_at?: string;
}

/** GET /admin/watts_chat_meta — conversation with the real Meta delivery status (from webhooks) */
export type MetaMessageStatus = "pending" | "sent" | "delivered" | "read" | "failed" | "received";

/** WhatsApp-style marks computed by the backend from the status and its timestamps */
export type MetaMessageTicks = "none" | "clock" | "single" | "double_gray" | "double_blue" | "error";

/** The template as approved on Meta (fetched by the backend, cached 30 min) */
export interface MetaTemplateDetails {
  name?: string | null;
  language?: string | null;
  category?: string | null;
  approval_status?: string | null;
  header?: { type?: string | null; text?: string | null } | null;
  body?: string | null;
  /** body with the guest's values filled in */
  rendered_body?: string | null;
  footer?: string | null;
  buttons?: Array<{ type?: string | null; text?: string | null; url?: string | null; phone_number?: string | null }> | null;
  parameters?: string[] | null;
  source?: string | null;
}

export interface MetaChatMessage {
  id: number;
  message_id?: string | null;
  phone?: string;
  name?: string | null;
  direction?: "outgoing" | "incoming";
  is_sent_by_me?: boolean | number;
  message_type?: string | null;
  /** ready to show (the rendered body for templates) */
  message?: string | null;
  raw_message?: string | null;
  template_name?: string | null;
  template_details?: MetaTemplateDetails | null;
  status?: MetaMessageStatus | null;
  status_ar?: string | null;
  ticks?: MetaMessageTicks | null;
  is_sent?: boolean;
  is_delivered?: boolean;
  is_read?: boolean;
  is_failed?: boolean;
  sent_at?: string | null;
  delivered_at?: string | null;
  read_at?: string | null;
  failed_at?: string | null;
  /** e.g. "08:10 PM" — when the message was sent/received */
  time_formatted?: string | null;
  /** e.g. "2026-12-26" — groups messages by day */
  date_key?: string | null;
  error_code?: string | number | null;
  error_message?: string | null;
  created_at?: string;
}

export interface MetaChatSummary {
  total?: number;
  incoming?: number;
  outgoing?: number;
  templates?: number;
  sent?: number;
  delivered?: number;
  read?: number;
  failed?: number;
  pending?: number;
}

export interface MetaChatConversation {
  messages: MetaChatMessage[];
  summary: MetaChatSummary | null;
  /** false when the backend couldn't fetch the templates from Meta (null: not reported) */
  templatesSynced: boolean | null;
  templatesSource: string | null;
  /** the sending WhatsApp number */
  displayPhoneNumber: string | null;
}

export const mediaService = {
  /** Voice greeting upload (Public Guest Portal) */
  uploadVoiceGreeting: async (
    formData: FormData,
    isCustom = false
  ): Promise<{ message?: string }> => {
    const endpoint = isCustom ? "/custom_event_voice" : "/event_voice";
    const { data } = await api.post<{ message?: string }>(endpoint, formData);
    return data;
  },

  /** Admin Dashboard Event Memories (Kwmemories / BestCustomMemories) */
  getAdminEventMemories: async (
    eventId: string | number,
    page = 1,
    isCustom = false
  ): Promise<PaginatedResponse<MemoryItem>> => {
    const { data } = isCustom
      ? await api.get<unknown>(`/api/user/best_custom_memories/${eventId}`, {
          params: { page },
        })
      : await api.post<unknown>(`/admin/event_memory`, undefined, {
          params: { event_id: eventId, page },
        });
    return extractPaginated<MemoryItem>(data, "memories");
  },

  /**
   * GET /api/admin/user_chat/messages/:userId?page&per_page — data.messages is a Laravel page,
   * ordered oldest → newest (page 1 = oldest).
   */
  getMessages: async (userId: string | number, page = 1, perPage = 50): Promise<ChatMessagesPage> => {
    const { data } = await api.get<{
      data?: { user?: ChatUserInfo | null; messages?: { data?: ChatMessage[]; current_page?: number; last_page?: number } };
    }>(`/api/admin/user_chat/messages/${userId}`, { params: { page, per_page: perPage } });
    const pg = data.data?.messages;
    return { messages: pg?.data ?? [], currentPage: pg?.current_page ?? page, lastPage: pg?.last_page ?? 1, user: data.data?.user ?? null };
  },

  /** Latest messages: page 1 tells how many pages exist, then the last page is loaded */
  getLatestMessages: async (userId: string | number): Promise<ChatMessagesPage> => {
    const first = await mediaService.getMessages(userId, 1);
    return first.lastPage > 1 ? mediaService.getMessages(userId, first.lastPage) : first;
  },

  /** POST /api/admin/user_chat/send_message — FormData: user_id, client_msg_id, msg, images[], video, document, voice, reply_to_id */
  sendMessage: async (formData: FormData, onUploadProgress?: (percent: number) => void): Promise<ChatMessage | undefined> => {
    const { data } = await api.post<{ data?: ChatMessage }>("/api/admin/user_chat/send_message", formData, {
      // images and videos can take longer than the client's default 30s: the legacy chat had no limit either
      timeout: 0,
      onUploadProgress: (e) => {
        if (onUploadProgress && e.total) onUploadProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
    return data.data;
  },

  markAllRead: async (userId: string | number): Promise<void> => {
    await api.post(`/api/admin/user_chat/read_all/${userId}`, {});
  },

  editMessage: async (msgId: number | string, msg: string): Promise<ChatMessage | undefined> => {
    const { data } = await api.put<{ data?: ChatMessage }>(`/api/user_chat/messages/${msgId}`, { msg });
    return data.data;
  },

  deleteMessage: async (msgId: number | string, scope: "me" | "everyone"): Promise<void> => {
    await api.delete(`/api/user_chat/messages/${msgId}`, { data: { scope } });
  },

  reactToMessage: async (msgId: number | string, emoji: string): Promise<Pick<ChatMessage, "reactions" | "my_reaction">> => {
    const { data } = await api.post<{ data?: Pick<ChatMessage, "reactions" | "my_reaction"> }>(
      `/api/user_chat/messages/${msgId}/react`,
      { emoji }
    );
    return data.data ?? {};
  },

  togglePin: async (msgId: number | string): Promise<boolean> => {
    const { data } = await api.post<{ data?: { is_pinned?: boolean } }>(`/api/user_chat/messages/${msgId}/pin`, {});
    return Boolean(data.data?.is_pinned);
  },

  /** Agora call signaling (same as old EventHost.jsx) */
  startCall: async (userId: string | number, callType: CallType): Promise<CallSessionPayload> => {
    const { data } = await api.post<{ data?: CallSessionPayload } & CallSessionPayload>(
      "/api/admin/user_chat/call/start",
      { user_id: userId, call_type: callType }
    );
    return data.data ?? data;
  },

  /** Join an incoming call: token for an existing channel */
  getCallToken: async (channelName: string): Promise<CallSessionPayload> => {
    const { data } = await api.post<{ data?: CallSessionPayload } & CallSessionPayload>(
      "/api/admin/user_chat/call/token",
      { channel_name: channelName }
    );
    return data.data ?? data;
  },

  endCall: async (channelName: string, reason: CallEndReason): Promise<void> => {
    await api.post("/api/admin/user_chat/call/end", { channel_name: channelName, reason });
  },
  /** POST /admin/send_message { phone, phone_numer_id, message } — legacy KwWhatsapp.jsx reply box */
  /** phone_numer_id = new_settings row id (not the raw Meta phone number id) */
  /** refreshTemplates: ask the backend to re-fetch the templates from Meta (?refresh_templates=1) */
  getWattsChatMeta: async (params: {
    phone: string;
    phone_numer_id: string | number;
    refreshTemplates?: boolean;
  }): Promise<MetaChatConversation> => {
    const { data } = await api.get<{
      data?: MetaChatMessage[];
      summary?: MetaChatSummary;
      templates_synced?: boolean;
      templates_source?: string;
      display_phone_number?: string;
    }>("/admin/watts_chat_meta", {
      params: { phone: params.phone, phone_numer_id: params.phone_numer_id, ...(params.refreshTemplates ? { refresh_templates: 1 } : {}) },
    });
    return {
      messages: Array.isArray(data?.data) ? data.data : [],
      summary: data?.summary ?? null,
      templatesSynced: typeof data?.templates_synced === "boolean" ? data.templates_synced : null,
      templatesSource: data?.templates_source ?? null,
      displayPhoneNumber: data?.display_phone_number ?? null,
    };
  },
  // WhatsApp Calling API (/admin/whatsapp_call/*) lives in metaCall.service.ts
  sendWattsMessage: async (payload: { phone: string; phone_numer_id: string | number; message: string }): Promise<void> => {
    await api.post("/admin/send_message", payload);
  },
};