import { api } from "@/lib/axios";

/** WhatsApp Web (QR-linked) sessions — /admin/wa_web/* */
export type WaSessionState = "qr_ready" | "connected" | "connecting" | "disconnected" | "logged_out" | string;

export interface WaSession {
  id: number;
  session_key: string;
  name?: string | null;
  phone?: string | null;
  status: WaSessionState;
  qr_code?: string | null;
  last_connected_at?: string | null;
}

export interface WaSessionStatus {
  session?: WaSession;
  data?: {
    session_key: string;
    state: WaSessionState;
    phone?: string | null;
    name?: string | null;
    qr_base64?: string | null;
  };
}

export interface WaChat {
  id: number;
  jid: string;
  phone?: string | null;
  name?: string | null;
  unread_count?: number;
  last_message?: string | null;
  last_message_at?: string | null;
}

export type WaMessageStatus = "sent" | "delivered" | "read" | "failed" | "received" | string;

export interface WaMessage {
  id: number | string;
  message_id?: string;
  jid?: string;
  from_me: boolean | number;
  sender_phone?: string | null;
  message_type?: string;
  body?: string | null;
  media_url?: string | null;
  status?: WaMessageStatus;
  message_timestamp?: string;
}

export type WaSendType = "text" | "image" | "video" | "document" | "audio";

/**
 * Body of POST messages/send. Media comes either as an uploaded `file` (sent as multipart/form-data)
 * or as a direct `media_url` (sent as JSON). `file_name` is the name the recipient sees.
 */
export interface WaSendPayload {
  to: string;
  type: WaSendType;
  text?: string;
  media_url?: string;
  file?: File | Blob;
  file_name?: string;
  caption?: string;
}

export const WA_WEB_KEYS = {
  sessions: ["wa-web", "sessions"] as const,
  status: (key: string) => ["wa-web", "status", key] as const,
  chats: (key: string) => ["wa-web", "chats", key] as const,
  messages: (key: string, jid: string) => ["wa-web", "messages", key, jid] as const,
};

const base = (key: string) => `/admin/wa_web/sessions/${encodeURIComponent(key)}`;

export const waWebService = {
  listSessions: async (): Promise<WaSession[]> => {
    const { data } = await api.get<{ data?: WaSession[] }>("/admin/wa_web/sessions");
    return data.data ?? [];
  },
  /** session_key: alpha_dash, max 100 */
  startSession: async (sessionKey: string): Promise<void> => {
    await api.post("/admin/wa_web/sessions/start", { session_key: sessionKey });
  },
  getStatus: async (sessionKey: string): Promise<WaSessionStatus> => {
    const { data } = await api.get<WaSessionStatus>(`${base(sessionKey)}/status`);
    return data;
  },
  logout: async (sessionKey: string): Promise<void> => {
    await api.post(`${base(sessionKey)}/logout`, {});
  },
  getChats: async (sessionKey: string): Promise<WaChat[]> => {
    const { data } = await api.get<{ data?: WaChat[] }>(`${base(sessionKey)}/chats`);
    return data.data ?? [];
  },
  getMessages: async (sessionKey: string, jid: string, limit = 50): Promise<WaMessage[]> => {
    const { data } = await api.get<{ data?: WaMessage[] }>(`${base(sessionKey)}/chats/${encodeURIComponent(jid)}/messages`, {
      params: { limit },
    });
    return data.data ?? [];
  },
  sendMessage: async (sessionKey: string, payload: WaSendPayload, onUploadProgress?: (percent: number) => void): Promise<void> => {
    const url = `${base(sessionKey)}/messages/send`;
    const { file, ...fields } = payload;
    if (!file) {
      await api.post(url, fields);
      return;
    }

    const fd = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== "") fd.append(key, String(value));
    }
    fd.append("file", file, fields.file_name || (file instanceof File ? file.name : "file"));
    await api.post(url, fd, {
      // The backend has no size limit, so large uploads must not be cut at the client's default 30s timeout
      timeout: 0,
      onUploadProgress: (e) => {
        if (onUploadProgress && e.total) onUploadProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
  },
  rejectCall: async (sessionKey: string, callId: string, callFrom: string): Promise<void> => {
    await api.post(`${base(sessionKey)}/calls/reject`, { call_id: callId, call_from: callFrom });
  },
};
