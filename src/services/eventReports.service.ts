import { api } from "@/lib/axios";
import type { PaginatedResponse } from "@/types";
import { extractPaginated } from "@/utils/apiResponse";
import type { SendEventUser } from "@/services/sendEvents.service";

/**
 * Events report-card drill-downs — 1:1 with legacy
 * EventKuwait/Info/Events/CradRouteItems/*.jsx (each card had its own page, API and bulk actions).
 * Send actions themselves are shared with the "الدعوات" tab via sendEventsService.
 */

/** Bulk buttons of the legacy TableEffSearchpage (hidden for scan_employee) */
export type ReportBulkAction =
  | "newFormat" // التصميم القديم / الجديد → new-send-event-invitation
  | "meta" // send_event_users (image | video | pdf)
  | "attendanceConfirm" // extra-templates/attendance_confirmation_message (رسالة تأكيد)
  | "linkInvitation" // send-link-invitation (دعوة بالرابط)
  | "custom" // send-custom-message
  | "congratulation" // send-congratulation-messages
  | "remember" // remember-users-to-event
  | "imageReminder" // events/send-reminders (التذكير بالصورة)
  | "wedding" // event_user/sendWedingMsg
  | "failTemplate" // sendMessageFashalTemplate
  | "delete"; // delete_selected_event_users

export type ReportColumnSet = "users" | "webChat" | "remember" | "failed";

/**
 * Invitation-status filter of the report lists (?status=x, or ?status[]=x&status[]=y for several).
 * "فشل" also covers failed-v2, which some backend send paths use.
 */
export const REPORT_STATUS_FILTERS: Array<{ key: string; label: string; values: string[] }> = [
  { key: "hold", label: "انتظار", values: ["hold"] },
  { key: "sent", label: "تم الإرسال", values: ["sent"] },
  { key: "delivered", label: "تم التسليم", values: ["delivered"] },
  { key: "read", label: "تمت القراءة", values: ["read"] },
  { key: "attend", label: "تأكيد الحضور", values: ["attend"] },
  { key: "not-attend", label: "اعتذار", values: ["not-attend"] },
  { key: "failed", label: "فشل", values: ["failed", "failed-v2"] },
];

export interface ReportKindConfig {
  /** GET /admin/:path/:eventId?page&search */
  path: string;
  /** collection key in the response */
  listKey: string;
  /** keys tried after listKey, in order, when listKey isn't in the response (legacy `a || b` fallbacks) */
  fallbackListKeys?: string[];
  /** GET /admin/:exportPath/:eventId → { data: [...] } (Exportallinvited / Exportchat) */
  exportPath?: string;
  bulk: ReportBulkAction[];
  /** per-row "تعديل الرقم" (update_event_users) */
  editMobile?: boolean;
  columns: ReportColumnSet;
  /** hold-event-details sent custom messages without the old/new picker (→ new_send) */
  customFixedMode?: "new";
  /** false: the list is already fixed to one status, so filtering by another would only empty it */
  statusFilter?: false;
  /** Status filters this list can never contain (the backend already excludes them) */
  hiddenStatusFilters?: string[];
}

export const EVENT_REPORT_KINDS: Record<string, ReportKindConfig> = {
  "all-invited-users": {
    path: "all-invited-users",
    listKey: "data",
    exportPath: "excel-all-invited-users",
    bulk: ["newFormat", "meta", "custom", "congratulation", "delete"],
    editMobile: true,
    columns: "users",
  },
  "event-qr-details": {
    path: "event-qr-details",
    listKey: "data",
    exportPath: "excel-event-qr-details",
    bulk: ["custom", "congratulation", "delete"],
    editMobile: true,
    columns: "users",
  },
  "confirmed-event-details": {
    path: "confirmed-event-details",
    listKey: "data",
    exportPath: "excel-confirmed-event-details",
    bulk: ["newFormat", "remember", "imageReminder", "delete"],
    editMobile: true,
    columns: "users",
  },
  "not-attend-event-details": {
    path: "not-attend-event-details",
    listKey: "data",
    exportPath: "excel-not-attend-event-details",
    bulk: ["delete"],
    editMobile: true,
    columns: "users",
    statusFilter: false, // status = not-attend
  },
  "hold-event-details": {
    path: "hold-event-details",
    listKey: "data",
    exportPath: "excel-hold-event-details",
    bulk: ["newFormat", "meta", "custom", "wedding", "delete"],
    editMobile: true,
    columns: "users",
    customFixedMode: "new",
    statusFilter: false, // status = hold
  },
  "failed-event-details": {
    path: "failed-event-details",
    listKey: "data",
    exportPath: "excel-failed-event-details",
    // "لم يتم التأكيد": also the send tab's attendance confirmation and link invitation
    bulk: ["newFormat", "meta", "attendanceConfirm", "linkInvitation", "custom", "congratulation", "delete"],
    editMobile: true,
    columns: "users",
    hiddenStatusFilters: ["not-attend"], // apologies are left out of this list
  },
  "qr-sent-event-details": {
    path: "qr-sent-event-details",
    listKey: "data",
    exportPath: "excel-qr-sent-event-details",
    bulk: ["delete"],
    editMobile: true,
    columns: "users",
  },
  is_remember: {
    path: "is_remember",
    listKey: "data",
    exportPath: "excel_is_remember",
    bulk: ["newFormat", "remember", "imageReminder", "delete"],
    columns: "remember",
  },
  not_remeber_users: {
    path: "not_remeber_users",
    // legacy NotRemember.jsx: data?.not_remember_users || data?.data
    listKey: "not_remember_users",
    fallbackListKeys: ["data"],
    exportPath: "excel_not_remember_users",
    bulk: ["newFormat", "remember", "imageReminder", "delete"],
    columns: "remember",
  },
  "non-attendance-event-details": {
    path: "non-attendance-event-details",
    listKey: "data",
    exportPath: "excel-non-attendance-event-details",
    bulk: ["delete"],
    editMobile: true,
    columns: "users",
    statusFilter: false, // status = attend
  },
  "confirmed-users-web-chat": {
    path: "confirmed-users-web-chat",
    listKey: "data",
    exportPath: "excel-confirmed-users-web-chat",
    bulk: ["newFormat", "remember", "imageReminder", "delete"],
    columns: "webChat",
  },
  faild_users: {
    path: "faild_users",
    listKey: "data",
    exportPath: "excel-failed-users",
    bulk: ["failTemplate", "wedding"],
    columns: "failed",
    statusFilter: false, // status = failed
  },
};

/** Message cards: GET /admin/:path/:id → messages (paginated); delete GET /admin/delete-event-messages/:msgId/:type */
export const EVENT_MESSAGE_KINDS = {
  "congratulations-event-messages-details": { deleteType: "congratulation" },
  "event-messages": { deleteType: "event_message" },
} as const;
export type EventMessageKind = keyof typeof EVENT_MESSAGE_KINDS;

export interface ReportUser extends SendEventUser {
  created_at?: string;
  remeber_at?: string | null;
  remember_at?: string | null;
  log?: string | null;
  message_id?: string | null;
  send_time?: string | null;
  event_user?: { name?: string } | null;
}

export interface EventMessage {
  id: number;
  name?: string;
  mobile?: string;
  message?: string;
  created_at?: string;
  reply?: Array<{ id: number; name?: string; message?: string }>;
}

export interface EventVoiceMessage {
  id: number;
  voice?: string | null;
  voice_url?: string | null;
  created_at?: string;
  event_user?: { name?: string; mobile?: string } | null;
}

export interface ReportListPage<T> extends PaginatedResponse<T> {
  /** event Item — legacy sent Item.file as the reminder attachment (file2) */
  item?: { file?: string | null };
}

/** Legacy FailedSentMessages: error text from the stored WhatsApp webhook log */
export function failedSendError(log?: string | null): string {
  try {
    const value = JSON.parse(log || "{}")?.entry?.[0]?.changes?.[0]?.value;
    const err = value?.statuses?.[0]?.errors?.[0];
    return err?.error_data?.details || err?.message || err?.title || "-";
  } catch {
    return "-";
  }
}

export const EVENT_REPORTS_KEYS = {
  list: (kind: string, eventId: string, page: number, search: string, statuses: string[] = []) =>
    ["event-reports", kind, eventId, page, search, statuses.join(",")] as const,
};

export const eventReportsService = {
  getList: async (
    cfg: ReportKindConfig,
    eventId: string,
    page: number,
    search: string,
    /** Invitation statuses to keep; empty = all (the backend's previous behaviour) */
    statuses: string[] = []
  ): Promise<ReportListPage<ReportUser>> => {
    const status = statuses.length === 1 ? statuses[0] : statuses.length > 1 ? statuses : undefined;
    const { data } = await api.get<{ Item?: { file?: string | null } }>(`/admin/${cfg.path}/${eventId}`, {
      // several values go out as status[]=a&status[]=b
      params: { page, search, ...(status ? { status } : {}) },
    });
    // Use the first key that is actually present in the response, in the legacy page's order.
    const body = (data ?? {}) as Record<string, unknown>;
    const key = [cfg.listKey, ...(cfg.fallbackListKeys ?? [])].find((k) => body[k] != null) ?? cfg.listKey;
    return { ...extractPaginated<ReportUser>(data, key), item: data?.Item };
  },

  getExport: async (exportPath: string, eventId: string): Promise<ReportUser[]> => {
    const { data } = await api.get<unknown>(`/admin/${exportPath}/${eventId}`);
    // { data: [...] } as the other exports; also a bare array or a paginator under data
    const body = data as { data?: unknown } | unknown[] | null;
    const rows = Array.isArray(body) ? body : body?.data;
    if (Array.isArray(rows)) return rows as ReportUser[];
    const nested = (rows as { data?: unknown } | null | undefined)?.data;
    return Array.isArray(nested) ? (nested as ReportUser[]) : [];
  },

  getMessages: async (kind: EventMessageKind, eventId: string, page: number, search: string) => {
    const { data } = await api.get<unknown>(`/admin/${kind}/${eventId}`, { params: { page, search } });
    return extractPaginated<EventMessage>(data, "messages");
  },

  /** legacy fired one GET per id (Promise.all) */
  deleteMessages: async (kind: EventMessageKind, ids: Array<string | number>) => {
    const type = EVENT_MESSAGE_KINDS[kind].deleteType;
    await Promise.all(ids.map((id) => api.get(`/admin/delete-event-messages/${id}/${type}`)));
  },

  /** GET /admin/events/voice_msgs/:id (legacy Congratulationvoice.jsx; ?user_id → event_host/voice_msgs) */
  getVoices: async (eventId: string, page: number, hostUserId?: string) => {
    const { data } = hostUserId
      ? await api.get<unknown>(`/admin/event_host/voice_msgs/${eventId}`, { params: { user_id: hostUserId, page } })
      : await api.get<unknown>(`/admin/events/voice_msgs/${eventId}`, { params: { page } });
    return extractPaginated<EventVoiceMessage>(data, "user_events");
  },

  deleteVoice: async (voiceId: number) => {
    await api.delete(`/admin/events/voice_msgs/delete/${voiceId}`);
  },

  /** POST /admin/update_event_users (old_event_users[0][id|name|mobile|users_count]) */
  updateMobile: async (row: { id: number; name: string; users_count?: number }, mobile: string) => {
    const fd = new FormData();
    fd.append("old_event_users[0][id]", String(row.id));
    fd.append("old_event_users[0][name]", row.name);
    fd.append("old_event_users[0][mobile]", mobile);
    fd.append("old_event_users[0][users_count]", String(row.users_count ?? 1));
    const { data } = await api.post<{ success?: string; message?: string }>("/admin/update_event_users", fd);
    return { message: data?.success ?? data?.message };
  },

  /** POST /admin/send_invite_utility_msg { event_id, users: [{ id, count }] } */
  sendInviteUtility: async (eventId: string, rows: Array<{ id: number; users_count?: number }>) => {
    const { data } = await api.post<{ message?: string }>("/admin/send_invite_utility_msg", {
      event_id: eventId,
      users: rows.map((r) => ({ id: r.id, count: r.users_count || 1 })),
    });
    return data ?? {};
  },

  /** POST /admin/sendMessageFashalTemplate { user_event_id, phone_setting_id } */
  sendFailTemplate: async (ids: number[], phoneSettingId: string) => {
    const { data } = await api.post<{ message?: string }>("/admin/sendMessageFashalTemplate", {
      user_event_id: ids,
      phone_setting_id: parseInt(phoneSettingId, 10),
    });
    return data ?? {};
  },
};
