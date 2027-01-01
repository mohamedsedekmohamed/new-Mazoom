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
    /** 8-character code typed in WhatsApp → Linked devices → Link with phone number instead */
    pairing_code?: string | null;
  };
}

/**
 * The number WhatsApp links with: country code and digits only, no + or spaces (201034433148).
 * Returns null when it isn't 8–30 digits (the backend's own check).
 */
export function normalizeWaPhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  return digits.length >= 8 && digits.length <= 30 ? digits : null;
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
  /** seconds; socket events and send replies may carry this instead of message_timestamp */
  timestamp?: number;
}

/** The backend's upload limit for messages/send (file) */
export const WA_MAX_UPLOAD_MB = 25;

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
  /** session_key: alpha_dash, max 100. With a phone the reply already carries data.pairing_code; without one the QR is prepared */
  startSession: async (sessionKey: string, phone?: string): Promise<WaSessionStatus> => {
    const { data } = await api.post<WaSessionStatus>("/admin/wa_web/sessions/start", {
      session_key: sessionKey,
      ...(phone ? { phone } : {}),
    });
    return data ?? {};
  },
  /** POST sessions/{key}/pairing-code { phone } → data.pairing_code (starts the session first if needed) */
  requestPairingCode: async (sessionKey: string, phone: string): Promise<string | null> => {
    const { data } = await api.post<WaSessionStatus>(`${base(sessionKey)}/pairing-code`, { phone });
    return data?.data?.pairing_code ?? null;
  },
  getStatus: async (sessionKey: string): Promise<WaSessionStatus> => {
    const { data } = await api.get<WaSessionStatus>(`${base(sessionKey)}/status`);
    return data;
  },
  /** Unlinks the device and deletes the session's auth files on the server; the session, its chats and messages stay (disconnected) */
  logout: async (sessionKey: string): Promise<void> => {
    await api.post(`${base(sessionKey)}/logout`, {});
  },
  /** DELETE sessions/{key}: removes the session itself from the list */
  deleteSession: async (sessionKey: string): Promise<void> => {
    await api.delete(base(sessionKey));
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
  /** Returns the sent message (with media_url) when the backend sends it back */
  sendMessage: async (sessionKey: string, payload: WaSendPayload, onUploadProgress?: (percent: number) => void): Promise<WaMessage | undefined> => {
    const url = `${base(sessionKey)}/messages/send`;
    const { file, ...fields } = payload;
    if (!file) {
      const { data } = await api.post<{ data?: WaMessage }>(url, fields);
      return data?.data;
    }

    const fd = new FormData();
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== "") fd.append(key, String(value));
    }
    fd.append("file", file, fields.file_name || (file instanceof File ? file.name : "file"));
    const { data } = await api.post<{ data?: WaMessage }>(url, fd, {
      // Uploads up to 25MB must not be cut at the client's default 30s timeout
      timeout: 0,
      onUploadProgress: (e) => {
        if (onUploadProgress && e.total) onUploadProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
    return data?.data;
  },
  rejectCall: async (sessionKey: string, callId: string, callFrom: string): Promise<void> => {
    await api.post(`${base(sessionKey)}/calls/reject`, { call_id: callId, call_from: callFrom });
  },
};
