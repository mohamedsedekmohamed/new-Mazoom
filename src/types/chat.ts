/**
 * Admin ↔ host chat (/api/admin/user_chat/*) — shapes from old Components/Chat/*.
 * Messages arrive from REST and from the private Echo channel user-chat.{userId}.
 */
export interface ChatAttachment {
  id?: number | string;
  type: "image" | "video" | "document" | "voice";
  url: string;
  name?: string | null;
  size?: number | null;
  mime_type?: string | null;
  metadata?: { quality?: string } | null;
}

export interface ChatReaction {
  emoji: string;
  count?: number;
  users?: unknown[];
}

export interface ChatMessage {
  id: number | string;
  client_msg_id?: string;
  msg?: string | null;
  /** true = sent by admin/employee side */
  is_admin?: boolean | number;
  image?: string | null;
  voice?: string | null;
  attachments?: ChatAttachment[];
  location?: { lat: number | string; lng: number | string; address?: string | null; is_live?: number | boolean; live_duration?: number | null } | null;
  contact?: { name?: string; phone?: string } | null;
  reply_to_id?: number | string | null;
  reply_to?: Pick<ChatMessage, "id" | "msg" | "is_admin"> | null;
  reactions?: ChatReaction[];
  my_reaction?: string | null;
  is_delivered?: boolean;
  is_user_read?: boolean;
  delivery_status?: string;
  is_pinned?: boolean;
  is_favorite?: boolean;
  is_edited?: boolean;
  is_deleted?: boolean;
  is_forwarded?: boolean;
  created_at?: string;
  time?: string;
  /** client-only optimistic state */
  local_status?: "sending" | "failed";
  /** client-only: upload progress (0–100) of a message with a file while it is sending */
  upload_percent?: number;
}

/** The other side of the chat, as GET user_chat/messages/{id} returns it (data.user) */
export interface ChatUserInfo {
  id: number;
  name?: string;
  mobile?: string;
  email?: string | null;
  /** "paid" | "not_paid" */
  is_paid?: string | null;
  /** "cash" | "key_net" */
  payment_type?: string | null;
}

export interface ChatMessagesPage {
  messages: ChatMessage[];
  lastPage: number;
  currentPage: number;
  user?: ChatUserInfo | null;
}

export interface ChatConversation {
  user_id: number;
  name: string;
  mobile?: string;
  image?: string | null;
  unread_count?: number;
  last_message?: string | null;
  last_message_at?: string | null;
}

export type CallType = "voice" | "video";

/** POST /call/start and /call/token return this (inside data) */
export interface CallSessionPayload {
  channel_name: string;
  token: string;
  app_id: string;
  uid?: number | string | null;
  call_type?: CallType;
}

/** Broadcast on public channel admin-user-chat as ".user_call_event" */
export interface CallEvent {
  action: "incoming" | "accepted" | "ended" | "rejected" | "cancelled" | "missed" | "busy";
  channel_name: string;
  call_type?: CallType;
  caller_name?: string;
  caller_role?: string;
  user_id?: number;
}

export type CallEndReason = "ended" | "cancelled" | "rejected" | "missed" | "busy";

export interface MemoryItem {
  id: number;
  image?: string | null;
  file?: string | null;
  image_url?: string | null;
  name?: string | null;
  type?: "image" | "video";
  caption?: string | null;
  likes_count?: number;
  is_liked?: boolean;
  user_name?: string | null;
  user?: { id?: number; name?: string } | null;
  created_at?: string;
}
