import { api } from "@/lib/axios";
import type { PaginatedResponse } from "@/types";
import { extractPaginated } from "@/utils/apiResponse";
import type { SendEventUser } from "@/services/sendEvents.service";

/**
 * Events "أصحاب الحدث" (event hosts) — 1:1 with legacy
 * CradRouteItems/EventHost.jsx, EventHostUsers.jsx and Iconroute/{Add,Edit}EventHostItem, EventHostItem, AddVistoreFromHost.
 * (Private invitations have their own host API in customEvents.service.)
 */

export interface EventHost {
  id: number;
  name: string;
  mobile?: string;
  mobile_code?: string;
  email?: string | null;
  role?: string;
  balance?: number | string;
  available?: number | string;
  created_at?: string;
}

/** POST /admin/event_host/report → counters */
export interface EventHostReport {
  invitees?: number;
  waiting?: number;
  confirm_attend?: number;
  not_attend?: number;
  qr?: number;
  apologize?: number;
  not_confirm?: number;
  send_Qr?: number;
  confirm_web_users?: number;
}

/** report card key → `type` sent to /admin/event_host/users and excel_users */
export const HOST_REPORT_CARDS: Array<{ type: string; label: string; field: keyof EventHostReport }> = [
  { type: "invitees", label: "عدد المدعوين", field: "invitees" },
  { type: "waiting", label: "قيد الانتظار", field: "waiting" },
  { type: "confirm", label: "تأكيد الحضور", field: "confirm_attend" },
  { type: "not_attend", label: "غير حاضر", field: "not_attend" },
  { type: "qr", label: "QR", field: "qr" },
  { type: "apologize", label: "اعتذار", field: "apologize" },
  { type: "not_confirm", label: "غير مؤكد", field: "not_confirm" },
  { type: "send_Qr", label: "تم إرسال QR", field: "send_Qr" },
  { type: "confirm_web_users", label: "تأكيد مستخدمي الويب", field: "confirm_web_users" },
];

export interface HostGuest extends SendEventUser {
  send_type?: string | null;
  created_at?: string;
  confirm_count?: number;
  apologize_count?: number;
}

export interface HostMemberRow {
  name: string;
  mobile: string;
  users_count: string;
  suit_num: string;
}

export const EVENT_HOSTS_KEYS = {
  list: (eventId: string, page: number, search: string) => ["event-hosts", eventId, page, search] as const,
  report: (eventId: string, hostId: string) => ["event-hosts", "report", eventId, hostId] as const,
  guests: (eventId: string, hostId: string, type: string, page: number, search: string) =>
    ["event-hosts", "guests", eventId, hostId, type, page, search] as const,
  item: (hostId: string) => ["event-hosts", "item", hostId] as const,
};

export const eventHostsService = {
  /** GET /admin/event_host/:eventId?page&search → Item (paginated) */
  list: async (eventId: string, page: number, search: string): Promise<PaginatedResponse<EventHost>> => {
    const { data } = await api.get<unknown>(`/admin/event_host/${eventId}`, { params: { page, search } });
    return extractPaginated<EventHost>(data, "Item");
  },

  /** GET /admin/event_host/item/:hostId → Item */
  getItem: async (hostId: string): Promise<Record<string, unknown> | null> => {
    const { data } = await api.get<{ Item?: Record<string, unknown> }>(`/admin/event_host/item/${hostId}`);
    return data?.Item ?? (data as Record<string, unknown> | null);
  },

  /** POST /admin/event_host (FormData: name, mobile_code, mobile, custom_invetaion, password, event_id) */
  create: async (eventId: string, v: { name: string; mobile_code: string; mobile: string; custom_invetaion: string; password: string }) => {
    const fd = new FormData();
    Object.entries({ ...v, event_id: String(Number(eventId)) }).forEach(([k, val]) => fd.append(k, val));
    await api.post("/admin/event_host", fd);
  },

  /** PUT /admin/event_host/:hostId { name, mobile, password? } */
  update: async (hostId: string, v: { name: string; mobile: string; password?: string }) => {
    const payload: Record<string, string> = { name: v.name.trim(), mobile: v.mobile.trim() };
    if (v.password?.trim()) payload.password = v.password.trim();
    await api.put(`/admin/event_host/${hostId}`, payload);
  },

  /** DELETE /admin/event_host/:hostId */
  remove: async (hostId: number) => {
    await api.delete(`/admin/event_host/${hostId}`);
  },

  /** POST /admin/import_users (event_id, user_id, file) */
  importExcel: async (eventId: string, hostId: number, file: File) => {
    const fd = new FormData();
    fd.append("event_id", eventId);
    fd.append("user_id", String(hostId));
    fd.append("file", file);
    await api.post("/admin/import_users", fd);
  },

  /** POST /admin/event_host/report { user_id, event_id } */
  report: async (eventId: string, hostId: string): Promise<EventHostReport> => {
    const { data } = await api.post<EventHostReport>("/admin/event_host/report", { user_id: hostId, event_id: eventId });
    return data ?? {};
  },

  /** POST /admin/event_host/users { user_id, event_id, type, page, search } → event_user (paginated) */
  guests: async (eventId: string, hostId: string, type: string, page: number, search: string) => {
    const { data } = await api.post<unknown>("/admin/event_host/users", {
      user_id: hostId,
      event_id: eventId,
      type,
      page,
      search,
    });
    return extractPaginated<HostGuest>(data, "event_user");
  },

  /** POST /admin/event_host/excel_users { user_id, event_id, type } → event_user[] */
  exportGuests: async (eventId: string, hostId: string, type: string): Promise<HostGuest[]> => {
    const { data } = await api.post<{ event_user?: HostGuest[] }>("/admin/event_host/excel_users", {
      user_id: hostId,
      event_id: eventId,
      type,
    });
    return Array.isArray(data?.event_user) ? data.event_user : [];
  },

  /** POST /admin/user_save_event_users — legacy sent one request per row (event_users[0][…]) */
  addMembers: async (eventId: string, hostId: string, rows: HostMemberRow[]) => {
    await Promise.all(
      rows.map((r) => {
        const fd = new FormData();
        fd.append("event_id", eventId);
        fd.append("user_id", hostId);
        fd.append("event_users[0][name]", r.name);
        fd.append("event_users[0][mobile]", r.mobile);
        fd.append("event_users[0][users_count]", r.users_count);
        fd.append("event_users[0][suit_num]", r.suit_num);
        return api.post("/admin/user_save_event_users", fd);
      })
    );
  },
};
