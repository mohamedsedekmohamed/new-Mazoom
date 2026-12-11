import { api } from "@/lib/axios";
import { extractEntity, extractPaginated } from "@/utils/apiResponse";
import type {
  CustomEventReport,
  EventFamilyMember,
  EventItem,
  EventLocationPayload,
  EventPackageDetails,
  EventStatusTab,
  EventUserItem,
  PaginatedResponse,
  PrivateEventItem,
  StandardEventReport,
} from "@/types";

export type EventScope = "all";
/** Legacy Privateinvitations.jsx tabs: now → /custom_events, support → /custom_events/support_custom_events, deleted → /custom_events/deleted_custom_events */
export type PrivateEventTab = "now" | "support" | "deleted";

export interface SelectOption {
  id: number;
  name: string;
}

export interface PhoneSettingOption {
  id: number;
  country_name?: string;
  phone_numer_id?: string;
  phone_number?: string;
}

export interface EventFormLists {
  /** `/admin/phone_setting/lists` → items (legacy forms use it as the country dropdown) */
  countries: SelectOption[];
  /** `/admin/events/phones_lists` → data */
  phones: PhoneSettingOption[];
  /** `/admin/events/event_lists` → employee (assistant_id / employee_support_id) */
  employees: SelectOption[];
  /** `/admin/events/event_lists` → scan_employee (scan_assistant_id, private invitations) */
  scanEmployees: SelectOption[];
}

export interface GuestChatMessage {
  id: number;
  msg?: string | null;
  image?: string | null;
  date?: string;
  time?: string;
  /** truthy when the guest sent it */
  user_sent?: boolean | number | string;
}

export interface ChatListUser {
  id: number;
  name?: string;
  mobile?: string;
  code?: string;
  status?: string;
  is_accepted?: string | number;
  is_sent?: string;
  is_delivered?: string;
  qr_sent?: string;
  scan?: string;
  send_time?: string | null;
  is_send_congratulation?: number;
  congratulation_msg?: Array<{ id: number; message?: string }>;
}

export interface EventChatList {
  event_users?: ChatListUser[];
  event_user?: ChatListUser;
  Item?: { title?: string; file?: string | null; date?: string; time?: string; address?: string };
  actions?: Array<{ id: number; action?: string; users_count?: number; msg?: string | null }>;
}

export interface UserOption {
  id: number;
  name: string;
  mobile?: string;
}

export interface EventListParams {
  scope?: EventScope;
  tab: EventStatusTab;
  page?: number;
  search?: string;
  countryId?: string | number;
}

export const EVENTS_KEYS = {
  all: ["events"] as const,
  list: (params: EventListParams) => ["events", "list", params] as const,
  detail: (id: string | number) => ["events", "detail", String(id)] as const,
  report: (id: string | number, isCustom = false) =>
    ["events", "report", String(id), { isCustom }] as const,
  privateList: (page?: number, search?: string, tab: PrivateEventTab = "now") =>
    ["private-events", "list", { page, search, tab }] as const,
  privateDetail: (id: string | number) =>
    ["private-events", "detail", String(id)] as const,
};

function resolveEventsEndpoint(tab: EventStatusTab): string {
  switch (tab) {
    case "current":
      return "/admin/events/all_current_events";
    case "expired":
      return "/admin/events/all_closed_events";
    case "deleted":
      return "/admin/events/all_deleted_events";
    case "support":
      return "/admin/events/support_events";
    default:
      return "/admin/events/all_events";
  }
}

export const eventsService = {
  /** List events respecting status tab (`all_events`, `all_current_events`, `all_closed_events`, `all_deleted_events`) */
  getEvents: async (params: EventListParams): Promise<PaginatedResponse<EventItem>> => {
    const endpoint = resolveEventsEndpoint(params.tab);
    const query: Record<string, string | number> = {};
    if (params.page) query.page = params.page;
    if (params.search) query.search = params.search;
    // Legacy AllDeleted.jsx never sent country_id (the country dropdown is hidden on that tab)
    if (params.countryId && params.tab !== "deleted") query.country_id = params.countryId;

    const { data } = await api.get<unknown>(endpoint, { params: query });
    return extractPaginated<EventItem>(data, "Items");
  },

  /** Country options for AllEvent country dropdown matching legacy AllEvent.jsx */
  getCountryFilterList: async (): Promise<Array<{ id: number; name: string }>> => {
    const { data } = await api.get<{ items?: Array<{ id: number; name: string }> }>(
      "/admin/phone_setting/lists"
    );
    return data.items ?? [];
  },

  /** GET /admin/events/:id (backend returns { Item } or { event } or { data }) */
  getEventById: async (id: string | number): Promise<EventItem> => {
    const { data } = await api.get<unknown>(`/admin/events/${id}`);
    return extractEntity<EventItem>(data, ["Item", "event"]);
  },

  /** GET /admin/events/:id/event-report */
  getEventReport: async (id: string | number): Promise<StandardEventReport> => {
    const { data } = await api.get<StandardEventReport>(`/admin/events/${id}/event-report`);
    return data;
  },

  /** GET /admin/custom_events/:id/event-report */
  getPrivateEventReport: async (id: string | number): Promise<CustomEventReport> => {
    const { data } = await api.get<CustomEventReport>(`/admin/custom_events/${id}/event-report`);
    return data;
  },

  /** Dropdown lists shared by the event and private-invitation forms (legacy AddAllEvent / AddPrivateinvitations) */
  getEventFormLists: async (): Promise<EventFormLists> => {
    const [countriesRes, phonesRes, listsRes] = await Promise.all([
      api.get<{ items?: SelectOption[] }>("/admin/phone_setting/lists"),
      api.get<{ data?: PhoneSettingOption[] }>("/admin/events/phones_lists"),
      api.get<{ employee?: SelectOption[]; scan_employee?: SelectOption[] }>(
        "/admin/events/event_lists"
      ),
    ]);

    return {
      countries: countriesRes.data.items ?? [],
      phones: phonesRes.data.data ?? [],
      employees: listsRes.data.employee ?? [],
      scanEmployees: listsRes.data.scan_employee ?? [],
    };
  },

  /** GET /admin/events/users_lists?search= (legacy SearchUserapi.jsx → Items.data) */
  searchUsers: async (search = ""): Promise<UserOption[]> => {
    const { data } = await api.get<{ Items?: { data?: UserOption[] } }>(
      "/admin/events/users_lists",
      { params: search ? { search } : {} }
    );
    return data.Items?.data ?? [];
  },

  /** GET /admin/users/:id (legacy SearchUserapi.jsx preload → Item) */
  getUserById: async (id: string | number): Promise<UserOption | null> => {
    const { data } = await api.get<{ Item?: UserOption }>(`/admin/users/${id}`);
    return data.Item ?? null;
  },

  /** POST /admin/events (FormData for image, pdf, video, qr coords) */
  createEvent: async (formData: FormData): Promise<EventItem> => {
    const { data } = await api.post<{ data?: EventItem; event?: EventItem } & EventItem>(
      "/admin/events",
      formData
    );
    return data.event ?? data.data ?? data;
  },

  /** POST /admin/events/:id (matching legacy EditAllEvent.jsx:32) */
  updateEvent: async (id: string | number, formData: FormData): Promise<EventItem> => {
    const { data } = await api.post<{ data?: EventItem; event?: EventItem } & EventItem>(
      `/admin/events/${id}`,
      formData
    );
    return data.event ?? data.data ?? data;
  },

  /** Legacy backend expects GET /admin/events/destroy/:id for active tabs and DELETE /admin/events/delete_event/:id for deleted tab */
  deleteEvent: async (id: string | number, isDeletedTab = false): Promise<void> => {
    if (isDeletedTab) {
      await api.delete(`/admin/events/delete_event/${id}`);
      return;
    }
    await api.get(`/admin/events/destroy/${id}`);
  },

  /** GET /admin/un-close-event/:id restores an archived/deleted event */
  restoreEvent: async (id: string | number): Promise<void> => {
    await api.get(`/admin/un-close-event/${id}`);
  },

  /** GET /admin/current-event/:id moves upcoming event to current */
  moveToCurrentEvent: async (id: string | number): Promise<void> => {
    await api.get(`/admin/current-event/${id}`);
  },

  /** GET /admin/close-event/:id closes current event */
  closeEvent: async (id: string | number): Promise<void> => {
    await api.get(`/admin/close-event/${id}`);
  },

  /** GET /admin/events/:id/event-location (fixed missing slash from legacy Kwlocation.jsx) */
  getEventLocation: async (
    id: string | number
  ): Promise<{ lat?: string | number; long?: string | number } | null> => {
    const { data } = await api.get<{
      Item?: { lat?: string | number; long?: string | number };
      data?: { lat?: string | number; long?: string | number };
    }>(`/admin/events/${id}/event-location`);
    return data.Item ?? data.data ?? null;
  },

  /** POST /admin/events/update_location/ matching legacy Kwlocation.jsx FormData contract */
  saveEventLocation: async (
    id: string | number,
    payload: EventLocationPayload
  ): Promise<{ message?: string }> => {
    const fd = new FormData();
    fd.append("id", String(id));
    fd.append("lat", String(payload.lat));
    fd.append("long", String(payload.long));
    if (payload.address) fd.append("address", payload.address);

    const { data } = await api.post<{ message?: string }>(
      `/admin/events/update_location/`,
      fd
    );
    return data;
  },

  /** Private / Custom Events */
  getPrivateEvents: async (
    page = 1,
    search = "",
    tab: PrivateEventTab = "now"
  ): Promise<PaginatedResponse<PrivateEventItem>> => {
    const endpoint =
      tab === "deleted"
        ? "/admin/custom_events/deleted_custom_events"
        : tab === "support"
        ? "/admin/custom_events/support_custom_events"
        : "/admin/custom_events";
    const { data } = await api.get<unknown>(endpoint, {
      params: { page, ...(search ? { search } : {}) },
    });

    return extractPaginated<PrivateEventItem>(data, "Item");
  },

  getPrivateEventById: async (id: string | number): Promise<PrivateEventItem> => {
    const { data } = await api.get<unknown>(`/admin/custom_events/${id}`);
    return extractEntity<PrivateEventItem>(data, ["Item", "custom_event"]);
  },

  createPrivateEvent: async (formData: FormData): Promise<PrivateEventItem> => {
    const { data } = await api.post<unknown>("/admin/custom_events", formData);
    return extractEntity<PrivateEventItem>(data, ["Item", "custom_event"]);
  },

  updatePrivateEvent: async (
    id: string | number,
    formData: FormData
  ): Promise<PrivateEventItem> => {
    const { data } = await api.post<unknown>(`/admin/custom_events/${id}`, formData);
    return extractEntity<PrivateEventItem>(data, ["Item", "custom_event"]);
  },

  deletePrivateEvent: async (id: string | number, isDeletedTab = false): Promise<void> => {
    if (isDeletedTab) {
      await api.delete(`/admin/custom_events/force_destroy/${id}`);
      return;
    }
    await api.delete(`/admin/custom_events/${id}`);
  },

  restorePrivateEvent: async (id: string | number): Promise<void> => {
    await api.get(`/admin/custom_events/restore_deleted/${id}`);
  },

  deleteSelectedEvents: async (
    items: Array<string | number>,
    isDeletedTab = false
  ): Promise<void> => {
    const endpoint = isDeletedTab ? "/admin/events/multi_delete" : "/admin/events/delete_items";
    await api.post(endpoint, { items });
  },

  deleteSelectedPrivateEvents: async (
    ids: Array<string | number>,
    isDeletedTab = false
  ): Promise<void> => {
    await Promise.all(
      ids.map((id) =>
        api.delete(
          isDeletedTab
            ? `/admin/custom_events/force_destroy/${id}`
            : `/admin/custom_events/${id}`
        )
      )
    );
  },

  /** Enter Event / Family List */
  getEventFamily: async (
    eventId: string | number,
    isCustom = false
  ): Promise<EventFamilyMember[]> => {
    const endpoint = isCustom
      ? `/admin/custom_event_family_search?custom_event_id=${eventId}`
      : `/admin/events/${eventId}/enter-event`;
    const { data } = await api.get<{
      event_family?: EventFamilyMember[];
      event_users?: EventFamilyMember[];
    }>(endpoint);
    return data.event_family ?? data.event_users ?? [];
  },

  searchEventFamily: async (
    eventId: string | number,
    params: { name?: string; mobile?: string },
    isCustom = false
  ): Promise<EventFamilyMember[]> => {
    const endpoint = isCustom
      ? "/admin/custom_event_family_search"
      : "/admin/event_family_search";
    const { data } = await api.get<{ event_users?: EventFamilyMember[] }>(endpoint, {
      params: isCustom ? { custom_event_id: eventId, ...params } : { event_id: eventId, ...params },
    });
    return data.event_users ?? [];
  },

  saveEventFamily: async (
    eventId: string | number,
    members: Array<{ name: string; mobile: string }>,
    isCustom = false
  ): Promise<void> => {
    const fd = new FormData();
    fd.append(isCustom ? "custom_event_id" : "event_id", String(eventId));
    members.forEach((m, i) => {
      fd.append(`event_users[${i}][name]`, m.name);
      fd.append(`event_users[${i}][mobile]`, m.mobile);
    });
    const endpoint = isCustom ? "/admin/save_custom_event_family" : "/admin/save_event_family";
    await api.post(endpoint, fd);
  },

  updateEventFamily: async (
    memberId: string | number,
    name: string,
    mobile: string,
    isCustom = false
  ): Promise<void> => {
    const fd = new FormData();
    fd.append("event_users[0][id]", String(memberId));
    fd.append("event_users[0][name]", name);
    fd.append("event_users[0][mobile]", mobile);
    const endpoint = isCustom ? "/admin/update_custom_event_family" : "/admin/update_event_family";
    await api.post(endpoint, fd);
  },

  openEventFamily: async (userId: string | number, isCustom = false): Promise<void> => {
    const endpoint = isCustom
      ? `/admin/open_custom_event_family/${userId}`
      : `/admin/open_event_family/${userId}`;
    await api.get(endpoint);
  },

  destroyEventFamily: async (userId: string | number, isCustom = false): Promise<void> => {
    const endpoint = isCustom
      ? `/admin/custom_event_family/destroy/${userId}`
      : `/admin/event_family/destroy/${userId}`;
    await api.get(endpoint);
  },

  /** My Package Management */
  getEventPackage: async (
    eventId: string | number,
    isCustom = false
  ): Promise<EventPackageDetails> => {
    // Legacy Privateinvitations/Event/Package.jsx: GET /admin/custom_events/my_package/:id (read-only)
    const endpoint = isCustom
      ? `/admin/custom_events/my_package/${eventId}`
      : `/admin/events/${eventId}/my-package`;
    const { data } = await api.get<unknown>(endpoint);
    return extractEntity<EventPackageDetails>(data, ["Item"]);
  },

  updateEventPackage: async (
    eventId: string | number,
    payload: Record<string, unknown>,
    isCustom = false
  ): Promise<void> => {
    const endpoint = isCustom
      ? `/admin/custom_events/${eventId}/update_my_package`
      : `/admin/events/${eventId}/update_my_package`;
    await api.put(endpoint, payload);
  },

  /** GET /admin/events/:id/chat-list → { event_users, event_user, Item, actions } (KwChat.jsx "واتساب لينك") */
  getEventChatList: async (eventId: string | number): Promise<EventChatList> => {
    const { data } = await api.get<EventChatList>(`/admin/events/${eventId}/chat-list`);
    return data ?? {};
  },

  /**
   * Guest chat transcript.
   * Events: POST /admin/event_user_chat?event_user_id= (KwChats.jsx)
   * Private invitations: GET /api/user/chat/custom_msgs/:id (ChatsCustom.jsx)
   */
  getGuestChat: async (guestId: string | number, isCustom = false): Promise<GuestChatMessage[]> => {
    const { data } = isCustom
      ? await api.get<{ messages?: GuestChatMessage[]; chat?: GuestChatMessage[] }>(
          `/api/user/chat/custom_msgs/${guestId}`
        )
      : await api.post<{ messages?: GuestChatMessage[]; chat?: GuestChatMessage[] }>(
          "/admin/event_user_chat",
          {},
          { params: { event_user_id: guestId } }
        );
    return data.messages ?? data.chat ?? [];
  },

  /** Report Card Drilldown Lists */
  getReportDrilldown: async (
    path: string,
    eventId: string | number,
    page = 1,
    search = ""
  ): Promise<PaginatedResponse<EventUserItem>> => {
    const { data } = await api.get<unknown>(`/admin/${path}/${eventId}`, {
      params: { page, ...(search ? { search } : {}) },
    });
    return extractPaginated<EventUserItem>(data, "user_events");
  },

  // ─── Custom Event Invitations Send Page (sendPageApi.js) ───────────────────

  /**
   * POST /admin/new-send-custom-event-invitation
   * Send image or PDF invitation to selected guests (custom events).
   */
  sendCustomInvitation: async (
    eventId: string | number,
    type: "image" | "pdf",
    userIds: Array<string | number>
  ): Promise<{ message?: string }> => {
    const fd = new FormData();
    fd.append("custom_event_id", String(eventId));
    fd.append("type", type);
    userIds.forEach((id, i) => fd.append(`users[${i}]`, String(id)));
    const { data } = await api.post<{ message?: string }>(
      "/admin/new-send-custom-event-invitation",
      fd
    );
    return data;
  },

  /**
   * GET /admin/custom_events/send_event_location/:userId
   * Send event location to a guest (custom events).
   */
  sendCustomEventLocation: async (userId: string | number): Promise<{ message?: string }> => {
    const { data } = await api.get<{ message?: string }>(
      `/admin/custom_events/send_event_location/${userId}`
    );
    return data;
  },

  /**
   * POST /admin/custom_events/re_send_custom_qr
   * Re-send QR codes to selected guests (custom events).
   */
  resendCustomQr: async (
    eventId: string | number,
    userIds: Array<string | number>
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/custom_events/re_send_custom_qr",
      { custom_event_id: Number(eventId), users: userIds }
    );
    return data;
  },

  /**
   * POST /admin/custom_events/send_custom_message
   * Send a custom WhatsApp message to selected guests (custom events).
   */
  sendCustomMessage: async (
    eventId: string | number,
    message: string,
    type: string,
    userIds: Array<string | number>
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/custom_events/send_custom_message",
      { message, custom_event_id: Number(eventId), users: userIds, type }
    );
    return data;
  },

  /**
   * POST /admin/send_congratulation_messages
   * Send congratulation messages to selected guests (custom events).
   */
  sendCongratulationMessages: async (
    eventId: string | number,
    userIds: Array<string | number>
  ): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/send_congratulation_messages",
      { custom_event_id: Number(eventId), users: userIds }
    );
    return data;
  },

  /**
   * PUT /admin/custom_events/status/:userId
   * Update a guest's confirmation status (confirm/apologize) for custom events.
   */
  updateCustomEventUserStatus: async (
    userId: string | number,
    status: "confirm" | "apologize" | string,
    count: number | string
  ): Promise<{ message?: string }> => {
    const { data } = await api.put<{ message?: string }>(
      `/admin/custom_events/status/${userId}`,
      { status, count }
    );
    return data;
  },

  /**
   * POST /admin/custom_events/remember_users_to_event
   * Send a timed reminder to selected guests (custom events).
   */
  sendCustomEventReminder: async (payload: {
    custom_event_id: string | number;
    message: string;
    date: string;
    time: string;
    users: Array<string | number>;
  }): Promise<{ message?: string }> => {
    const fd = new FormData();
    fd.append("message", payload.message);
    fd.append("custom_event_id", String(payload.custom_event_id));
    fd.append("date", payload.date);
    fd.append("time", payload.time);
    payload.users.forEach((id) => fd.append("users[]", String(id)));
    const { data } = await api.post<{ message?: string }>(
      "/admin/custom_events/remember_users_to_event",
      fd
    );
    return data;
  },

  /**
   * POST /admin/custom_events/send_message
   * Send a personal congratulation or apology message to a single guest (custom events).
   */
  sendPersonalCustomMessage: async (payload: {
    custom_event_id: string | number;
    custom_user_id: string | number;
    type: string;
    msg: string;
  }): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>(
      "/admin/custom_events/send_message",
      {
        custom_event_id: Number(payload.custom_event_id),
        custom_user_id: payload.custom_user_id,
        type: payload.type,
        msg: payload.msg,
      }
    );
    return data;
  },

  /**
   * GET /admin/custom_host_voice_msgs/:eventId
   * Retrieve host voice messages for a custom event.
   */
  getCustomHostVoiceMsgs: async (
    eventId: string | number,
    userId?: string | number
  ): Promise<unknown> => {
    const { data } = await api.get<unknown>(
      `/admin/custom_host_voice_msgs/${eventId}`,
      userId !== undefined ? { params: { user_id: userId } } : {}
    );
    return data;
  },

  /**
   * POST /admin/custom_user_memory
   * Fetch memories for a specific custom event guest.
   */
  getCustomUserMemory: async (
    customUserId: string | number
  ): Promise<Array<{ id: number; image?: string | null; file?: string | null }>> => {
    const { data } = await api.post<{
      memories?: Array<{ id: number; image?: string | null; file?: string | null }>;
    }>("/admin/custom_user_memory", { custom_user_id: customUserId });
    return data.memories ?? [];
  },

  /**
   * POST /admin/send-custom-message
   * Send a custom message with optional image attachment (old_send / new_send) to event guests.
   */
  sendCustomMessageWithFile: async (payload: {
    event_id: string | number;
    message: string;
    sending_type: "old_send" | "new_send";
    image?: File | null;
    users: Array<{ id: string | number; users_count: string | number }>;
  }): Promise<{ message?: string }> => {
    const fd = new FormData();
    fd.append("sending_type", payload.sending_type);
    fd.append("event_id", String(payload.event_id));
    fd.append("message", payload.message);
    if (payload.image) fd.append("image", payload.image);
    payload.users.forEach((u, i) => {
      fd.append(`users[${i}][id]`, String(u.id));
      fd.append(`users[${i}][users_count]`, String(u.users_count));
    });
    const { data } = await api.post<{ message?: string }>("/admin/send-custom-message", fd);
    return data;
  },
  /**
   * GET /admin/events/:id/send-events or /admin/custom_events/:id/send-events
   * Fetch the list of guests eligible to receive broadcast invitations.
   */
  getSendEventsList: async (
    eventId: string | number,
    page = 1,
    isCustom = false,
    search = ""
  ): Promise<PaginatedResponse<EventUserItem>> => {
    const endpoint = isCustom
      ? `/admin/custom_events/${eventId}/send-events`
      : `/admin/events/${eventId}/send-events`;
    const { data } = await api.get<unknown>(endpoint, { params: search ? { page, search } : { page } });
    return extractPaginated<EventUserItem>(data, "event_users");
  },
};