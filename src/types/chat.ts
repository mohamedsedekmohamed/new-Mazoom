export type ChatMessageType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "location"
  | "contact";

export interface ChatReaction {
  id?: number;
  emoji: string;
  user_id?: number;
  sender_type?: string;
}

export interface ChatMessage {
  id: number | string;
  user_id?: number;
  sender_type?: "admin" | "user" | "employee";
  message?: string | null;
  type: ChatMessageType;
  file?: string | null;
  media_url?: string | null;
  lat?: number | string | null;
  long?: number | string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  reply_to_id?: number | string | null;
  reply_to?: ChatMessage | null;
  is_read?: boolean | number;
  is_delivered?: boolean | number;
  is_pinned?: boolean | number;
  is_favorite?: boolean | number;
  is_edited?: boolean | number;
  deleted_for_everyone?: boolean | number;
  reactions?: ChatReaction[];
  created_at: string;
  isOptimistic?: boolean;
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

export type CallStatus = "idle" | "ringing" | "outgoing" | "active" | "ended";

export interface CallSessionPayload {
  call_id?: number | string;
  channel_name: string;
  token: string;
  app_id: string;
  uid?: number | string | null;
  call_type: CallType;
  caller_name?: string;
  user_id?: number;
}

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
