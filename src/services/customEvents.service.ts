import { api } from "@/lib/axios";
import { extractPaginated } from "@/utils/apiResponse";
import type { PaginatedResponse } from "@/types";

/**
 * Private-invitation (custom_events) endpoints that only exist under
 * /dashboard/privateinvitations/... in the legacy app (Report/*, EventHost/*, CustomVoice).
 * Endpoints shared with regular events stay in events.service / guests.service (with `isCustom`).
 */

export interface CustomCountUser {
  id: number;
  name: string;
  mobile: string;
  users_count?: number;
  confirm_count?: number;
  apologize_count?: number;
  scan_count?: number;
  scan?: string | null;
  qr?: string | null;
  uu_id?: string | null;
  suit_num?: string | number | null;
}

export interface CustomGuestMessage {
  id: number;
  name?: string;
  mobile?: string;
  msg?: string;
  type?: string;
  created_at?: string;
  user?: { id?: number; name?: string; mobile?: string } | null;
  custom_user_id?: number;
}

export interface CustomVoiceMessage {
  id: number;
  voice?: string | null;
  voice_url?: string | null;
  voice_path?: string | null;
  file?: string | null;
  created_at?: string;
  custom_event_user?: { id?: number; name?: string; mobile?: string } | null;
  event_user?: { id?: number; name?: string; mobile?: string } | null;
}

export interface EventHostItem {
  id: number;
  name: string;
  mobile?: string;
  mobile_code?: string;
  email?: string | null;
  role?: string | null;
  balance?: number | null;
  available?: number | null;
  created_at?: string;
  custom_invetaion?: number | null;
}

export interface HostCustomUser {
  id: number;
  name: string;
  mobile?: string;
  scan?: string | null;
  scan_count?: number;
  users_count?: number;
  send_qr?: number;
  created_at?: string;
}

/** ConfirmCount.jsx / ApologizeCount.jsx / QRUser.jsx */
export type CustomCountKind = "confirm_count" | "apologize_count" | "qr_count";

const COUNT_RESPONSE_KEY: Record<CustomCountKind, string> = {
  confirm_count: "user_events",
  apologize_count: "user_events",
  qr_count: "custom_event_users",
};

const COUNT_EXCEL_ENDPOINT: Record<CustomCountKind, string> = {
  confirm_count: "excel_confirm_count",
  apologize_count: "excel_apologize_count",
  qr_count: "excel_qr_count",
};

/** Details.jsx per-host report tabs (POST { custom_event_id, user_id, search }) */
export type HostDetailsTabKey =
  | "visitor"
  | "qr"
  | "congrate"
  | "apologize_msg"
  | "apologize"
  | "confirm";

export const HOST_DETAILS_TABS: Array<{
  key: HostDetailsTabKey;
  label: string;
  endpoint: string;
  responseKey: string;
  isMessages?: boolean;
}> = [
  { key: "visitor", label: "الزوار", endpoint: "excel_event_host_visitor", responseKey: "visitors_count" },
  { key: "qr", label: "QR", endpoint: "excel_event_host_qr", responseKey: "qr_count" },
  { key: "congrate", label: "رسائل التهنئة", endpoint: "excel_event_host_congrate_msg", responseKey: "congratulation_msg", isMessages: true },
  { key: "apologize_msg", label: "رسائل الاعتذار", endpoint: "excel_event_host_apologize_msg", responseKey: "apologize_msg", isMessages: true },
  { key: "apologize", label: "المعتذرون", endpoint: "excel_event_host_apologize", responseKey: "apologize_count" },
  { key: "confirm", label: "المؤكدون", endpoint: "excel_event_host_confirm", responseKey: "confirm_count" },
];

export const CUSTOM_EVENTS_KEYS = {
  counts: (kind: CustomCountKind, id: string, page: number, search: string) =>
    ["private-events", "counts", kind, id, { page, search }] as const,
  messages: (kind: "congratulation" | "apologize", id: string) =>
    ["private-events", "messages", kind, id] as const,
  voices: (id: string, page: number, userId?: string | number) =>
    ["private-events", "voices", id, { page, userId }] as const,
  hosts: (id: string, page: number, search: string) =>
    ["private-events", "hosts", id, { page, search }] as const,
  host: (userId: string) => ["private-events", "host", userId] as const,
  hostReport: (id: string, userId: string) => ["private-events", "host-report", id, userId] as const,
  hostTab: (id: string, userId: string, tab: HostDetailsTabKey, search: string) =>
    ["private-events", "host-tab", id, userId, tab, search] as const,
};

export const customEventsService = {
  /** GET /admin/custom_events/{confirm_count|apologize_count|qr_count}/:id?page&search */
  getCountList: async (
    kind: CustomCountKind,
    eventId: string | number,
    page = 1,
    search = ""
  ): Promise<PaginatedResponse<CustomCountUser>> => {
    const { data } = await api.get<unknown>(`/admin/custom_events/${kind}/${eventId}`, {
      params: { page, search },
    });
    return extractPaginated<CustomCountUser>(data, COUNT_RESPONSE_KEY[kind]);
  },

  /** GET /admin/custom_events/excel_{confirm|apologize|qr}_count/:id → { user_events: [] } */
  getCountExport: async (kind: CustomCountKind, eventId: string | number): Promise<CustomCountUser[]> => {
    const { data } = await api.get<{ user_events?: CustomCountUser[] }>(
      `/admin/custom_events/${COUNT_EXCEL_ENDPOINT[kind]}/${eventId}`
    );
    return data.user_events ?? [];
  },

  /** GET /admin/custom_events/:id/all_event_users → { user_events: [] } (ExportEventUsers.jsx) */
  getAllEventUsersExport: async (eventId: string | number): Promise<CustomCountUser[]> => {
    const { data } = await api.get<{ user_events?: CustomCountUser[] }>(
      `/admin/custom_events/${eventId}/all_event_users`
    );
    return data.user_events ?? [];
  },

  /** GET /admin/custom_events/{congratulation_msg|apologize_msg}/:id → { messages: [] } */
  getGuestMessages: async (
    kind: "congratulation" | "apologize",
    eventId: string | number
  ): Promise<CustomGuestMessage[]> => {
    const { data } = await api.get<{ messages?: CustomGuestMessage[] }>(
      `/admin/custom_events/${kind}_msg/${eventId}`
    );
    return data.messages ?? [];
  },

  /** DELETE /admin/custom_events/delete_{congratulation|apologize}_msg  body { items: [{ id }] } */
  deleteGuestMessages: async (
    kind: "congratulation" | "apologize",
    ids: Array<string | number>
  ): Promise<void> => {
    await api.delete(`/admin/custom_events/delete_${kind}_msg`, {
      data: { items: ids.map((id) => ({ id })) },
    });
  },

  /**
   * GET /admin/custom_voice_msgs/:id?page  — or, for one event host,
   * GET /admin/custom_host_voice_msgs/:id?user_id&page (CongratulatioVoice.jsx / CustomVoice.jsx)
   */
  getVoiceMessages: async (
    eventId: string | number,
    page = 1,
    hostUserId?: string | number
  ): Promise<PaginatedResponse<CustomVoiceMessage>> => {
    const endpoint = hostUserId
      ? `/admin/custom_host_voice_msgs/${eventId}`
      : `/admin/custom_voice_msgs/${eventId}`;
    const { data } = await api.get<Record<string, unknown>>(endpoint, {
      params: hostUserId ? { user_id: hostUserId, page } : { page },
    });
    const key = ["user_events", "voice_messages", "data"].find(
      (k) => data && typeof data === "object" && k in data
    );
    return extractPaginated<CustomVoiceMessage>(data, key);
  },

  /** DELETE /admin/events/voice_msgs/delete/:id */
  deleteVoiceMessage: async (id: string | number): Promise<void> => {
    await api.delete(`/admin/events/voice_msgs/delete/${id}`);
  },

  /** POST /admin/custom_event_memory?custom_event_id= → { memories } (Memory.jsx) */
  getEventMemoryUsers: async (
    eventId: string | number
  ): Promise<Array<{ id: number; name?: string; mobile?: string; image?: string | null }>> => {
    const { data } = await api.post<{
      memories?: Array<{ id: number; name?: string; mobile?: string; image?: string | null }>;
    }>("/admin/custom_event_memory", undefined, { params: { custom_event_id: eventId } });
    return data.memories ?? [];
  },

  // ─── Event hosts (HostCustomEvent.jsx / EventHost/*) ─────────────────────

  /** GET /admin/event_host/custom/:id?page&search → { Item: paginated } */
  getEventHosts: async (
    eventId: string | number,
    page = 1,
    search = ""
  ): Promise<PaginatedResponse<EventHostItem>> => {
    const { data } = await api.get<unknown>(`/admin/event_host/custom/${eventId}`, {
      params: { page, search },
    });
    return extractPaginated<EventHostItem>(data, "Item");
  },

  /** GET /admin/event_host/item/:userId → { Item } (InfoEventHost.jsx) */
  getEventHost: async (userId: string | number): Promise<Record<string, unknown> | null> => {
    const { data } = await api.get<{ Item?: Record<string, unknown> }>(
      `/admin/event_host/item/${userId}`
    );
    return data.Item ?? null;
  },

  /** POST /admin/event_host (FormData: name, mobile_code, mobile, custom_invetaion, password, custom_event_id) */
  createEventHost: async (payload: {
    custom_event_id: string | number;
    name: string;
    mobile_code: string;
    mobile: string;
    custom_invetaion: string | number;
    password: string;
  }): Promise<void> => {
    const fd = new FormData();
    Object.entries(payload).forEach(([k, v]) => fd.append(k, String(v)));
    await api.post("/admin/event_host", fd);
  },

  /** PUT /admin/event_host/:userId { password } (EditEventHost.jsx) */
  updateEventHostPassword: async (userId: string | number, password: string): Promise<void> => {
    await api.put(`/admin/event_host/${userId}`, { password });
  },

  /** DELETE /admin/event_host/:userId */
  deleteEventHost: async (userId: string | number): Promise<void> => {
    await api.delete(`/admin/event_host/${userId}`);
  },

  /** POST /admin/event_host/custom_users { user_id, custom_event_id } → { custom_event_user } */
  getHostCustomUsers: async (
    eventId: string | number,
    userId: string | number
  ): Promise<HostCustomUser[]> => {
    const { data } = await api.post<{
      custom_event_user?: HostCustomUser[] | { data?: HostCustomUser[] };
      data?: { custom_event_user?: HostCustomUser[] };
    }>("/admin/event_host/custom_users", { user_id: userId, custom_event_id: eventId });
    const raw = data.custom_event_user ?? data.data?.custom_event_user ?? [];
    return Array.isArray(raw) ? raw : raw.data ?? [];
  },

  /** POST /admin/custom_events/save_host_event_users (JSON) */
  saveHostEventUser: async (payload: {
    custom_event_id: string | number;
    user_id: string | number;
    name: string;
    mobile: string;
    users_count: string | number;
    suit_num: string | number;
  }): Promise<void> => {
    await api.post("/admin/custom_events/save_host_event_users", {
      custom_event_id: Number(payload.custom_event_id),
      user_id: Number(payload.user_id),
      event_users: [
        {
          name: payload.name,
          users_count: Number(payload.users_count) || 1,
          mobile: payload.mobile,
          suit_num: payload.suit_num,
        },
      ],
    });
  },

  /** POST /admin/custom-event-user-import (custom_event_id, user_id, file) — host-scoped import */
  importHostUsersExcel: async (
    eventId: string | number,
    userId: string | number,
    file: File
  ): Promise<void> => {
    const fd = new FormData();
    fd.append("custom_event_id", String(eventId));
    fd.append("user_id", String(userId));
    fd.append("file", file);
    await api.post("/admin/custom-event-user-import", fd);
  },

  /** GET /admin/mobile_codes → { Item: [{ code, ar_country_name }] } */
  getMobileCodes: async (): Promise<Array<{ code: string; ar_country_name?: string }>> => {
    const { data } = await api.get<{ Item?: Array<{ code: string; ar_country_name?: string }> }>(
      "/admin/mobile_codes"
    );
    return data.Item ?? [];
  },

  /** POST /admin/custom_events/event_host_report { custom_event_id, user_id } */
  getHostReport: async (
    eventId: string | number,
    userId: string | number
  ): Promise<Record<string, number | string | null>> => {
    const { data } = await api.post<Record<string, number | string | null>>(
      "/admin/custom_events/event_host_report",
      { custom_event_id: Number(eventId), user_id: Number(userId) }
    );
    return data ?? {};
  },

  /** POST /admin/custom_events/excel_event_host_* { custom_event_id, user_id, search } */
  getHostTabRows: async (
    eventId: string | number,
    userId: string | number,
    tab: HostDetailsTabKey,
    search = ""
  ): Promise<Array<Record<string, unknown>>> => {
    const cfg = HOST_DETAILS_TABS.find((t) => t.key === tab)!;
    const { data } = await api.post<Record<string, unknown>>(
      `/admin/custom_events/${cfg.endpoint}`,
      { custom_event_id: Number(eventId), user_id: Number(userId), search }
    );
    const rows = data?.[cfg.responseKey];
    return Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
  },
};
