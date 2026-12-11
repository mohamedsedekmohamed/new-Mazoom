import { api } from "@/lib/axios";
import { extractPaginated } from "@/utils/apiResponse";
import type {
  CallSessionPayload,
  CallType,
  ChatConversation,
  ChatMessage,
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

  getMessages: async (userId: string | number): Promise<ChatMessage[]> => {
    const { data } = await api.get<{
      messages?: ChatMessage[];
      data?: ChatMessage[];
    }>(`/api/admin/user_chat/messages/${userId}`);
    return data.messages ?? data.data ?? [];
  },

  sendMessage: async (formData: FormData): Promise<ChatMessage> => {
    const { data } = await api.post<{ message?: ChatMessage; data?: ChatMessage } & ChatMessage>(
      "/api/admin/user_chat/send_message",
      formData
    );
    return data.data ?? data.message ?? data;
  },

  markAllRead: async (userId: string | number): Promise<void> => {
    await api.post(`/api/admin/user_chat/read_all/${userId}`);
  },

  /** Agora RTC Call signaling */
  startCall: async (userId: string | number, callType: CallType): Promise<CallSessionPayload> => {
    const { data } = await api.post<{ data?: CallSessionPayload } & CallSessionPayload>(
      "/api/admin/user_chat/call/start",
      { user_id: userId, call_type: callType }
    );
    return data.data ?? data;
  },

  getCallToken: async (callId: string | number): Promise<CallSessionPayload> => {
    const { data } = await api.post<{ data?: CallSessionPayload } & CallSessionPayload>(
      "/api/admin/user_chat/call/token",
      { call_id: callId }
    );
    return data.data ?? data;
  },

  endCall: async (callId: string | number): Promise<void> => {
    await api.post("/api/admin/user_chat/call/end", { call_id: callId });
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
  sendWattsMessage: async (payload: { phone: string; phone_numer_id: string | number; message: string }): Promise<void> => {
    await api.post("/admin/send_message", payload);
  },
};