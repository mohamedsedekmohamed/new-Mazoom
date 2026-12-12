import { api } from "@/lib/axios";
import { extractPaginated } from "@/utils/apiResponse";
import type {
  CallEndReason,
  CallSessionPayload,
  CallType,
  ChatConversation,
  ChatMessage,
  ChatMessagesPage,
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
export type MetaMessageStatus = "sent" | "delivered" | "read" | "failed" | "received";

export interface MetaChatMessage {
  id: number;
  message_id?: string | null;
  phone?: string;
  name?: string | null;
  direction?: "outgoing" | "incoming";
  is_sent_by_me?: boolean | number;
  message_type?: string | null;
  message?: string | null;
  template_name?: string | null;
  status?: MetaMessageStatus | null;
  status_ar?: string | null;
  sent_at?: string | null;
  delivered_at?: string | null;
  read_at?: string | null;
  failed_at?: string | null;
  error_code?: string | number | null;
  error_message?: string | null;
  created_at?: string;
}

/** GET /admin/whatsapp_call/permission → data.permission.status + actions */
export interface MetaCallPermission {
  permission?: { status?: string; expiration_time?: number };
  actions?: Array<{ action_name: string; can_perform_action: boolean }>;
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

  /** Guest Photo Memories (Public Guest Portal) */
  getMemories: async (
    codeOrId: string | number,
    isCustom = false
  ): Promise<MemoryItem[]> => {
    const endpoint = isCustom
      ? `/api/user/memories/custom_memories/${codeOrId}`
      : `/api/user/memories/event_code_memory/${codeOrId}`;
    const { data } = await api.get<{ memories?: MemoryItem[]; data?: MemoryItem[] }>(endpoint);
    return data.memories ?? data.data ?? [];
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

  uploadMemories: async (
    formData: FormData,
    isCustom = false
  ): Promise<{ message?: string }> => {
    const endpoint = isCustom
      ? "/api/user/memories/send_custom_memories"
      : "/api/user/memories/send_memories";
    const { data } = await api.post<{ message?: string }>(endpoint, formData);
    return data;
  },

  /** Broadcasts & WhatsApp Send endpoints */
  sendInvitationBroadcast: async (
    endpoint: string,
    payload: FormData | Record<string, unknown>
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(endpoint, payload);
    return data;
  },

  /** Admin Chat Conversations & Messages */
  getConversations: async (): Promise<ChatConversation[]> => {
    const { data } = await api.get<{
      conversations?: ChatConversation[];
      data?: ChatConversation[];
    }>("/api/admin/user_chat/conversations");
    return data.conversations ?? data.data ?? [];
  },

  /**
   * GET /api/admin/user_chat/messages/:userId?page&per_page — data.messages is a Laravel page,
   * ordered oldest → newest (page 1 = oldest).
   */
  getMessages: async (userId: string | number, page = 1, perPage = 50): Promise<ChatMessagesPage> => {
    const { data } = await api.get<{
      data?: { messages?: { data?: ChatMessage[]; current_page?: number; last_page?: number } };
    }>(`/api/admin/user_chat/messages/${userId}`, { params: { page, per_page: perPage } });
    const pg = data.data?.messages;
    return { messages: pg?.data ?? [], currentPage: pg?.current_page ?? page, lastPage: pg?.last_page ?? 1 };
  },

  /** Latest messages: page 1 tells how many pages exist, then the last page is loaded */
  getLatestMessages: async (userId: string | number): Promise<ChatMessagesPage> => {
    const first = await mediaService.getMessages(userId, 1);
    return first.lastPage > 1 ? mediaService.getMessages(userId, first.lastPage) : first;
  },

  /** POST /api/admin/user_chat/send_message — FormData: user_id, client_msg_id, msg, images[], video, document, voice, reply_to_id */
  sendMessage: async (formData: FormData): Promise<ChatMessage | undefined> => {
    const { data } = await api.post<{ data?: ChatMessage }>("/api/admin/user_chat/send_message", formData);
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
  /**
   * GET /admin/watts_chat
   * Fetch WhatsApp Meta conversation history for a guest phone number.
   */
  /** GET /admin/watts_chat?phone&phone_numer_id — Meta WhatsApp conversation with one number */
  getWattsChat: async (params: { phone: string; phone_numer_id: string | number }): Promise<WattsChatMessage[]> => {
    const { data } = await api.get<{ data?: WattsChatMessage[] }>("/admin/watts_chat", { params });
    return data.data ?? [];
  },

  /** POST /admin/send_message { phone, phone_numer_id, message } — legacy KwWhatsapp.jsx reply box */
  /** phone_numer_id = new_settings row id (not the raw Meta phone number id) */
  getWattsChatMeta: async (params: { phone: string; phone_numer_id: string | number }): Promise<MetaChatMessage[]> => {
    const { data } = await api.get<{ data?: MetaChatMessage[] }>("/admin/watts_chat_meta", { params });
    return data.data ?? [];
  },
  /** Meta Calling API — phone_numer_id = new_settings row id */
  metaCallPermission: async (phone: string, phoneNumerId: string | number): Promise<MetaCallPermission> => {
    const { data } = await api.get<{ data?: MetaCallPermission }>("/admin/whatsapp_call/permission", {
      params: { phone, phone_numer_id: phoneNumerId },
    });
    return data.data ?? {};
  },
  metaCallRequestPermission: async (phone: string, phoneNumerId: string | number): Promise<void> => {
    await api.post("/admin/whatsapp_call/request_permission", {
      phone,
      phone_numer_id: Number(phoneNumerId),
      template_name: "request_call_permission",
      language: "ar",
      components: [],
    });
  },
  /** Turn on user-initiated calling for a number (customers can call the business) */
  metaCallEnable: async (phoneNumerId: string | number): Promise<void> => {
    await api.post("/admin/whatsapp_call/enable", {
      phone_numer_id: Number(phoneNumerId),
      status: "ENABLED",
      call_icon_visibility: "DEFAULT",
      callback_permission_status: "DISABLED",
    });
  },
  sendWattsMessage: async (payload: { phone: string; phone_numer_id: string | number; message: string }): Promise<void> => {
    await api.post("/admin/send_message", payload);
  },
};