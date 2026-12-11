import { api } from "@/lib/axios";
import { extractEntity, extractPaginated } from "@/utils/apiResponse";
import type {
  EventUserItem,
  CustomGuestPortalResponse,
  GuestPortalResponse,
  PaginatedResponse,
  ScanDataResponse,
  ScanQrPayload,
  ScanQrResponse,
  VisitorItem,
} from "@/types";

export interface VisitorInputRow {
  name: string;
  mobile: string;
  users_count: string | number;
  suit_num: string | number;
}

export const GUESTS_KEYS = {
  eventUsers: (eventId: string | number, page?: number, search?: string, isCustom = false) =>
    ["guests", "event-users", String(eventId), { page, search, isCustom }] as const,
  visitors: (eventId: string | number, page?: number, search?: string, isCustom = false) =>
    ["guests", "visitors", String(eventId), { page, search, isCustom }] as const,
  portal: (userCode: string, isCustom = false) =>
    ["guests", "portal", { userCode, isCustom }] as const,
};

export const guestsService = {
  /** GET /admin/events/:eventId/event-users or /admin/custom_events/:eventId/event-users (returns { user_events }) */
  getEventUsers: async (
    eventId: string | number,
    page = 1,
    search = "",
    isCustom = false
  ): Promise<PaginatedResponse<EventUserItem>> => {
    const endpoint = isCustom
      ? `/admin/custom_events/${eventId}/event-users`
      : `/admin/events/${eventId}/event-users`;
    const { data } = await api.get<unknown>(endpoint, {
      params: { page, ...(search ? { search } : {}) },
    });

    return extractPaginated<EventUserItem>(data, "user_events");
  },

  /** GET /admin/events/:eventId/event-visitors or /admin/custom_events/:eventId/event-visitors (returns { event_users }) */
  getEventVisitors: async (
    eventId: string | number,
    page = 1,
    search = "",
    isCustom = false
  ): Promise<PaginatedResponse<EventUserItem>> => {
    const endpoint = isCustom
      ? `/admin/custom_events/${eventId}/event-visitors`
      : `/admin/events/${eventId}/event-visitors`;
    const { data } = await api.get<unknown>(endpoint, {
      params: { page, ...(search ? { search } : {}) },
    });

    return extractPaginated<EventUserItem>(data, "event_users");
  },

  /**
   * Batch insert visitors via FormData (`event_id` or `custom_event_id` + `event_users[i][*]`).
   */
  addEventVisitors: async (
    eventId: string | number,
    visitors: VisitorInputRow[],
    isCustom = false
  ): Promise<VisitorItem> => {
    const fd = new FormData();
    fd.append(isCustom ? "custom_event_id" : "event_id", String(eventId));
    visitors.forEach((visitor, idx) => {
      fd.append(`event_users[${idx}][name]`, visitor.name);
      fd.append(`event_users[${idx}][mobile]`, visitor.mobile);
      fd.append(`event_users[${idx}][users_count]`, String(visitor.users_count));
      fd.append(`event_users[${idx}][suit_num]`, String(visitor.suit_num));
    });

    const endpoint = isCustom ? "/admin/save_custom_event_users" : "/admin/save_event_users";
    const { data } = await api.post<unknown>(endpoint, fd);
    return extractEntity<VisitorItem>(data);
  },

  addEventVisitor: async (
    eventId: string | number,
    visitor: VisitorInputRow,
    isCustom = false
  ): Promise<VisitorItem> => guestsService.addEventVisitors(eventId, [visitor], isCustom),

  /** Legacy backend expects GET /admin/event_users/destroy/:id or /admin/custom_event_users/destroy/:id */
  deleteEventUser: async (userId: string | number, isCustom = false): Promise<void> => {
    const endpoint = isCustom
      ? `/admin/custom_event_users/destroy/${userId}`
      : `/admin/event_users/destroy/${userId}`;
    await api.get(endpoint);
  },

  /** POST /admin/delete_selected_event_users or /admin/delete_selected_custom_event_users */
  deleteSelectedEventUsers: async (
    ids: Array<string | number>,
    eventId: string | number,
    isCustom = false
  ): Promise<void> => {
    if (isCustom) {
      await api.post("/admin/delete_selected_custom_event_users", {
        users: ids,
        custom_event_id: eventId,
      });
      return;
    }
    await api.post("/admin/delete_selected_event_users", {
      users: ids.map((id) => ({ id })),
      custom_event_id: eventId,
    });
  },

  /** Step 1: POST /admin/scan_data (events) or /admin/custom_events/scan_data (private invitations) */
  fetchScanData: async (qrId: string | number, isCustom = false): Promise<ScanDataResponse> => {
    const { data } = await api.post<ScanDataResponse>(
      isCustom ? "/admin/custom_events/scan_data" : "/admin/scan_data",
      { qr_id: qrId }
    );
    return data;
  },

  /** Step 2: POST /admin/scan_qr (events) or /admin/custom_events/scan_qr (private invitations) */
  scanQrCode: async (payload: ScanQrPayload, isCustom = false): Promise<ScanQrResponse> => {
    const { data } = await api.post<ScanQrResponse>(
      isCustom ? "/admin/custom_events/scan_qr" : "/admin/scan_qr",
      payload
    );
    return data;
  },

  /** Public Guest Portal: GET /event-login/:userCode or /custom_event_login/:userCode */
  getGuestPortal: async (
    userCode: string,
    isCustom = false
  ): Promise<GuestPortalResponse> => {
    const endpoint = isCustom
      ? `/custom_event_login/${userCode}`
      : `/event-login/${userCode}`;
    const { data } = await api.get<GuestPortalResponse>(endpoint);
    return data;
  },

  /** Private invitation guest page: GET /custom_event_login/:userCode (flat custom-event-user object) */
  getCustomGuestPortal: async (userCode: string): Promise<CustomGuestPortalResponse> => {
    const { data } = await api.get<CustomGuestPortalResponse>(`/custom_event_login/${userCode}`);
    return data;
  },

  /** POST /new-save-event-user-action (RSVP Confirm/Refuse + Congratulation â€” standard events) */
  submitGuestRsvp: async (payload: {
    event_user_id: number;
    code?: string;
    action: "accept_event" | "refuse_event" | "yes_receive_congratulation";
    users_count: number | string;
    msg?: string;
  }): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/new-save-event-user-action",
      payload
    );
    return data;
  },

  /**
   * Custom Event public RSVP actions (Eventlogincustom.jsx equivalents).
   * These parallel `/new-save-event-user-action` but use separate endpoints per action.
   */
  confirmCustomEventAttendance: async (
    userId: string | number,
    count: number | string
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      `/custom_event_confirm_count/${userId}`,
      { confirm_count: count }
    );
    return data;
  },

  apologizeCustomEvent: async (
    userId: string | number,
    count: number | string
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      `/custom_event_applogize_count/${userId}`,
      { apologize: count }
    );
    return data;
  },

  sendCustomEventApologyMessage: async (
    userId: string | number,
    msg: string
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      `/custom_event_apologize_msg/${userId}`,
      { msg }
    );
    return data;
  },

  sendCustomEventCongratulationMessage: async (
    userId: string | number,
    msg: string
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      `/custom_event_congratulation_msg/${userId}`,
      { msg }
    );
    return data;
  },

  /** POST /admin/event-user-import or /admin/custom-event-user-import */
  importVisitorsExcel: async (
    eventId: string | number,
    file: File,
    isCustom = false
  ): Promise<{ message?: string }> => {
    const fd = new FormData();
    fd.append(isCustom ? "custom_event_id" : "event_id", String(eventId));
    fd.append("file", file);
    const endpoint = isCustom
      ? "/admin/custom-event-user-import"
      : "/admin/event-user-import";
    const { data } = await api.post<{ message?: string }>(endpoint, fd);
    return data;
  },

  /** POST /admin/update_event_users */
  updateEventUser: async (fd: FormData): Promise<void> => {
    await api.post("/admin/update_event_users", fd);
  },

  /** POST /admin/update_custom_event_users (FormData: custom_event_id + event_users[0][id|name|mobile|users_count|suit_num]) */
  updateCustomEventUser: async (
    eventId: string | number,
    user: {
      id: string | number;
      name: string;
      mobile: string;
      users_count: string | number;
      suit_num: string | number;
    }
  ): Promise<void> => {
    const fd = new FormData();
    fd.append("custom_event_id", String(eventId));
    fd.append("event_users[0][id]", String(user.id));
    fd.append("event_users[0][name]", user.name);
    fd.append("event_users[0][mobile]", user.mobile);
    fd.append("event_users[0][users_count]", String(user.users_count));
    fd.append("event_users[0][suit_num]", String(user.suit_num));
    await api.post("/admin/update_custom_event_users", fd);
  },

  /** POST /admin/event_user_memory */
  getEventUserMemories: async (
    eventUserId: string | number
  ): Promise<Array<{ id: number; image?: string | null; file?: string | null }>> => {
    const { data } = await api.post<{
      memories?: Array<{ id: number; image?: string | null; file?: string | null }>;
    }>("/admin/event_user_memory", {}, { params: { event_user_id: eventUserId } });
    return data.memories ?? [];
  },

  /** Per-user broadcast quick actions (send-qr, send-new-qr, is-send-event, accept-user-event, refuse-user-event, qr-is-send) */
  triggerGuestGetAction: async (path: string, userId: string | number): Promise<void> => {
    await api.get(`/admin/${path}/${userId}`);
  },

  triggerGuestPostAction: async (
    path: string,
    userId?: string | number,
    payload: Record<string, unknown> = {}
  ): Promise<{ message?: string }> => {
    const url = userId !== undefined ? `/admin/${path}/${userId}` : `/admin/${path}`;
    const { data } = await api.post<{ message?: string }>(url, payload);
    return data;
  },
  /** GET /admin/accept-user-event/:id — accept attendance with users_count param */
  acceptUserEvent: async (
    userId: string | number,
    usersCount: string | number = 1
  ): Promise<{ message?: string }> => {
    const { data } = await api.get<{ message?: string }>(
      `/admin/accept-user-event/${userId}`,
      { params: { users_count: usersCount } }
    );
    return data;
  },

  /** GET /admin/login-user/:id — log in a user by admin */
  loginUserByAdmin: async (
    userId: string | number,
    usersCount: string | number = 1
  ): Promise<{ message?: string }> => {
    const { data } = await api.get<{ message?: string }>(
      `/admin/login-user/${userId}`,
      { params: { users_count: usersCount } }
    );
    return data;
  },

  /** POST /admin/send-congratulation-message — personal congrats to a single guest */
  sendCongratulationMessage: async (payload: {
    msg1: string;
    event_users_id: string | number;
  }): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/send-congratulation-message",
      payload
    );
    return data;
  },

  /** POST /admin/send-apologize-message — personal apology (via query params) */
  sendApologizeMessage: async (payload: {
    user_id: string | number;
    msg2: string;
  }): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/send-apologize-message",
      {},
      { params: { user_id: payload.user_id, msg2: payload.msg2 } }
    );
    return data;
  },

  /** POST /admin/event_user/sendEventDetailsMsg — send event details to selected guests */
  sendEventDetailsMsg: async (payload: {
    phone_setting_id: string | number;
    user_event_id: Array<string | number>;
  }): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/event_user/sendEventDetailsMsg",
      payload
    );
    return data;
  },

  /** POST /admin/event_user/sendWedingMsg — send wedding message to selected guests */
  sendWeddingMsg: async (payload: {
    phone_setting_id: string | number;
    user_event_id: Array<string | number>;
  }): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/event_user/sendWedingMsg",
      payload
    );
    return data;
  },
};