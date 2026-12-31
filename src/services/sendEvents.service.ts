import { api } from "@/lib/axios";
import type { EventUserItem, PaginatedResponse } from "@/types";
import { extractPaginated } from "@/utils/apiResponse";

/**
 * Endpoints behind the events "الدعوات" tab — 1:1 with legacy EventKuwait/Info/Events/KwSend.jsx.
 * (Private invitations use a different set: see eventsService.sendCustom* / customEvents.service.)
 */

export type SendStatusFilter =
  | "all"
  | "attend"
  | "not-attend"
  | "hold"
  | "read"
  | "failed"
  | "sent-from-dashboard"
  | "sent"
  | "delivered"
  | "date"
  | "pending";

export const SEND_STATUS_FILTERS: Array<{ value: SendStatusFilter; label: string }> = [
  { value: "all", label: "الكل" },
  { value: "attend", label: "تم الحضور" },
  { value: "not-attend", label: "لم يحضر" },
  { value: "hold", label: "قيد الانتظار" },
  { value: "read", label: "تمت القراءة" },
  { value: "failed", label: "فشل الإرسال" },
  { value: "sent-from-dashboard", label: "أُرسلت من اللوحة" },
  { value: "sent", label: "تم الإرسال" },
  { value: "delivered", label: "تم التسليم" },
  { value: "date", label: "التاريخ" },
  { value: "pending", label: "الانتظار" },
];

/** "" = all (legacy sent nothing), "true" / "false" */
export type QrSentFilter = "" | "true" | "false";

export type MediaType = "image" | "video" | "pdf";
/** legacy "old" / "new" send popup → sending_type value */
export type SendingMode = "old" | "new";
export const sendingTypeValue = (mode: SendingMode) => (mode === "old" ? "old_send" : "new_send");

/** Meta template of "التذكير بالصورة" (events/send-reminders) */
export const IMAGE_REMINDER_TEMPLATE = "reminder";

export interface SendEventUser extends EventUserItem {
  is_sent?: string;
  sent_from?: string | null;
  is_delivered?: string;
  is_read?: string;
  qr_sent?: string;
  is_new_sent?: number | string;
  phone_number?: string | null;
  accept_count?: number;
  is_send_congratulation?: number;
  qr_image?: { qr_link?: string } | null;
}

export interface SendEventsPage extends PaginatedResponse<SendEventUser> {
  /** event Item (legacy used Item.file as the reminder attachment) */
  item?: { file?: string | null; title?: string };
}

export interface SendEventsFilters {
  page?: number;
  search?: string;
  status?: SendStatusFilter;
  qrSent?: QrSentFilter;
}

type UserRef = { id: string | number; users_count?: number };
const toUsersPayload = (users: UserRef[]) =>
  users.map((u) => ({ id: u.id, users_count: u.users_count ?? 1 }));

/** Allowed values of change_status_event_users */
export const EVENT_USER_STATUSES = ["hold", "sent", "delivered", "read", "attend", "not-attend", "failed"] as const;
export type EventUserStatus = (typeof EVENT_USER_STATUSES)[number];

const post = async (url: string, body?: unknown, params?: Record<string, unknown>) => {
  const { data } = await api.post<{ message?: string }>(url, body ?? {}, params ? { params } : undefined);
  return data ?? {};
};
const get = async (url: string, params?: Record<string, unknown>) => {
  const { data } = await api.get<{ message?: string }>(url, params ? { params } : undefined);
  return data ?? {};
};

export const SEND_EVENTS_KEYS = {
  list: (eventId: string, f: SendEventsFilters) => ["send-events", eventId, f] as const,
};

export const sendEventsService = {
  /** GET /admin/events/:id/send-events?page&search&status&qr_sent */
  getList: async (eventId: string | number, f: SendEventsFilters): Promise<SendEventsPage> => {
    const params: Record<string, unknown> = { page: f.page ?? 1 };
    if (f.search) params.search = f.search;
    if (f.status && f.status !== "all") params.status = f.status;
    if (f.qrSent) params.qr_sent = f.qrSent;
    const { data } = await api.get<{ Item?: SendEventsPage["item"] }>(`/admin/events/${eventId}/send-events`, { params });
    return { ...extractPaginated<SendEventUser>(data, "event_users"), item: data?.Item };
  },

  /** GET /admin/events/:id/all_send_events → event_users (ExportEvent.jsx) */
  getAllForExport: async (eventId: string | number): Promise<SendEventUser[]> => {
    const { data } = await api.get<{ event_users?: SendEventUser[] }>(`/admin/events/${eventId}/all_send_events`);
    return data?.event_users ?? [];
  },

  // ─── Row actions ─────────────────────────────────────────────────────────
  sendQr: (uid: number, phoneSettingId: string) => post(`/admin/send-qr/${uid}`, { phone_setting_id: phoneSettingId }),
  sendNewQr: (uid: number, phoneSettingId: string) => post(`/admin/send-new-qr/${uid}`, { phone_setting_id: phoneSettingId }),
  sendLocation: (uid: number, phoneSettingId: string) =>
    post(`/admin/send-event-location/${uid}`, { phone_setting_id: phoneSettingId }),
  sendDetails: (uids: number[], phoneSettingId: string) =>
    post("/admin/event_user/sendEventDetailsMsg", { phone_setting_id: phoneSettingId, user_event_id: uids }),
  accept: (uid: number, usersCount: number) => get(`/admin/accept-user-event/${uid}`, { users_count: usersCount }),
  refuse: (uid: number) => get(`/admin/refuse-user-event/${uid}`),
  verifyQr: (uid: number) => get(`/admin/qr-is-send/${uid}`),
  login: (uid: number, usersCount: number) => get(`/admin/login-user/${uid}`, { users_count: usersCount }),
  congratulate: (uid: number, msg: string) => post("/admin/send-congratulation-message", { msg1: msg, event_users_id: uid }),
  apologize: (uid: number, msg: string) => post("/admin/send-apologize-message", null, { user_id: uid, msg2: msg }),
  /** extra templates: send_congratulation_ar_new | reply_apologize | send_flow(&count) */
  extraTemplate: (template: "send_congratulation_ar_new" | "reply_apologize" | "send_flow", uid: number, count?: number) =>
    get(`/admin/extra-templates/${template}`, { event_user_id: uid, ...(count ? { count } : {}) }),
  /** POST /admin/extra-templates/attendance_confirmation_message — { event_users: number[], new_setting_id } */
  sendAttendanceConfirmation: (uids: number[], newSettingId: string) =>
    post("/admin/extra-templates/attendance_confirmation_message", { event_users: uids, new_setting_id: Number(newSettingId) }),
  /** PUT /admin/change_status_event_users — set a guest status manually (server accepts PUT only) */
  changeStatus: async (uid: number, status: EventUserStatus) => {
    const { data } = await api.put<{ message?: string }>("/admin/change_status_event_users", { event_user_id: uid, status });
    return data ?? {};
  },
  /** POST /admin/update-user-mobile (query params) */
  updateUser: (uid: number, v: { name: string; mobile: string; users_count: string | number }) =>
    post("/admin/update-user-mobile", null, { event_user_id: uid, ...v }),

  // ─── Bulk actions ────────────────────────────────────────────────────────
  /** "Meta" (old design): POST /admin/send_event_users */
  sendMeta: (eventId: string, type: MediaType, phoneSettingId: string, users: UserRef[]) =>
    post("/admin/send_event_users", { event_id: eventId, type, phone_setting_id: phoneSettingId, users: toUsersPayload(users) }),
  /** old / new design: POST /admin/new-send-event-invitation */
  sendNewFormat: (eventId: string, fileType: MediaType, newDesign: boolean, users: UserRef[]) =>
    post("/admin/new-send-event-invitation", { event_id: eventId, file_type: fileType, new_design: newDesign, users: toUsersPayload(users) }),
  sendLinkInvitation: (type: MediaType, phoneSettingId: string, ids: number[]) =>
    post("/admin/send-link-invitation", { event_user_id: ids, type, phone_setting_id: Number(phoneSettingId) }),
  sendWedding: (ids: number[], phoneSettingId: string) =>
    post("/admin/event_user/sendWedingMsg", { user_event_id: ids, phone_setting_id: parseInt(phoneSettingId, 10) }),
  sendCongratulations: (eventId: string, mode: SendingMode, phoneSettingId: string, ids: number[]) => {
    const fd = new FormData();
    fd.append("sending_type", sendingTypeValue(mode));
    fd.append("event_id", eventId);
    fd.append("phone_setting_id", phoneSettingId);
    ids.forEach((id, i) => fd.append(`users[${i}][id]`, String(id)));
    return post("/admin/send-congratulation-messages", fd);
  },
  sendCustomMessage: (p: {
    eventId: string;
    mode: SendingMode;
    type: MediaType;
    phoneSettingId: string;
    message: string;
    file?: File | null;
    users: UserRef[];
  }) => {
    const fd = new FormData();
    fd.append("message", p.message);
    fd.append("event_id", p.eventId);
    fd.append("sending_type", sendingTypeValue(p.mode));
    fd.append("type", p.type);
    fd.append("phone_setting_id", p.phoneSettingId);
    if (p.file) fd.append("file", p.file);
    p.users.forEach((u, i) => {
      fd.append(`users[${i}][id]`, String(u.id));
      fd.append(`users[${i}][users_count]`, String(u.users_count ?? 1));
    });
    return post("/admin/send-custom-message", fd);
  },
  /** "دعوة رسمية": POST /admin/send-custom-media-message (type, file, users[i], param1..5) */
  sendCustomMedia: (type: MediaType, file: File, ids: number[], params: string[]) => {
    const fd = new FormData();
    fd.append("type", type);
    fd.append("file", file);
    ids.forEach((id, i) => fd.append(`users[${i}]`, String(id)));
    params.forEach((v, i) => fd.append(`param${i + 1}`, v.trim()));
    return post("/admin/send-custom-media-message", fd);
  },
  /**
   * "تذكير" (date reminder): POST /admin/remember-users-to-event.
   * sending_type2 = old_send / new_send — the user picks it before the form, as on the legacy page.
   */
  sendReminder: (p: {
    eventId: string;
    mode: SendingMode;
    message: string;
    date: string;
    time: string;
    phoneSettingId: string;
    fileUrl?: string | null;
    ids: number[];
  }) => {
    const fd = new FormData();
    fd.append("sending_type2", sendingTypeValue(p.mode));
    fd.append("message2", p.message);
    fd.append("event_id", p.eventId);
    fd.append("date", p.date);
    fd.append("time", p.time);
    fd.append("phone_setting_id", p.phoneSettingId);
    if (p.fileUrl) fd.append("file2", p.fileUrl);
    p.ids.forEach((id, i) => fd.append(`users[${i}][id]`, String(id)));
    return post("/admin/remember-users-to-event", fd);
  },
  /**
   * "التذكير بالصورة": schedules the image reminder for the given guests.
   * POST /admin/events/send-reminders { event_users: [ids], reminder_at: "YYYY-MM-DD HH:mm:ss", template_name: "reminder" }
   */
  sendImageReminders: (ids: number[], reminderAt: string) =>
    post("/admin/events/send-reminders", { event_users: ids, reminder_at: reminderAt, template_name: IMAGE_REMINDER_TEMPLATE }),
  /** POST /admin/delete_selected_event_users (users[i][id]) */
  deleteUsers: (ids: Array<string | number>) => {
    const fd = new FormData();
    ids.forEach((id, i) => fd.append(`users[${i}][id]`, String(id)));
    return post("/admin/delete_selected_event_users", fd);
  },
};

/** Legacy custom-media validation: image=PNG, video=MP4, pdf=PDF */
export function validateCustomMediaFile(file: File | null, type: MediaType): string | null {
  if (!file) return "يرجى اختيار ملف للرفع";
  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  if (type === "image" && !(name.endsWith(".png") || mime === "image/png"))
    return "صيغة الصورة غير صالحة! يجب أن يكون الملف بصيغة PNG فقط (.png)";
  if (type === "video" && !(name.endsWith(".mp4") || mime === "video/mp4"))
    return "صيغة الفيديو غير صالحة! يجب أن يكون الملف بصيغة MP4 فقط (.mp4)";
  if (type === "pdf" && !(name.endsWith(".pdf") || mime === "application/pdf"))
    return "صيغة المستند غير صالحة! يجب أن يكون الملف بصيغة PDF فقط (.pdf)";
  return null;
}
