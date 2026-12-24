import { api } from "@/lib/axios";
import { extractEntity, extractPaginated } from "@/utils/apiResponse";
import type {
  AssistantAttendanceReport,
  AssistantItem,
  AssistantLocationLog,
  AttendanceRecord,
  ClientUserItem,
  ContactMessageItem,
  CountryItem,
  CurrencyItem,
  DesignItem,
  ManagerItem,
  MobileCodeItem,
  NegotiationDetail,
  NegotiationItem,
  PackageItem,
  PaginatedMeta,
  PaginatedResponse,
  PaymentMethodItem,
  PhoneSettingItem,
  PricingItem,
  PointSettings,
  PointSettingsPayload,
  RedeemPointItem,
  WalletChargeItem,
  WalletChargeUpdatePayload,
  RedeemPointsResponse,
  ReservationFilters,
  ReservationItem,
  ReservationOrder,
  ReservationPayload,
  ReservationReport,
  ReservationUserOption,
  SubscriberItem,
  SystemSettings,
  UserCreateListsResponse,
  UserOrderItem,
  UseItem,
} from "@/types";

/** ReservationFilters → the query params the reservation list and report take (empty ones left out) */
const reservationFilterParams = (f: ReservationFilters) => ({
  ...(f.countryId ? { country_id: f.countryId } : {}),
  ...(f.dateFrom ? { date_from: f.dateFrom } : {}),
  ...(f.dateTo ? { date_to: f.dateTo } : {}),
});

export const ADMIN_KEYS = {
  detail: (key: string, id: string | number) => ["admin", key, "detail", String(id)] as const,
  settings: ["admin", "settings"] as const,
  pointSettings: ["admin", "point-settings"] as const,
  reservationLists: (search: string, page: number) => ["admin", "reservation-lists", search, page] as const,
  reservationOrders: (userId: number) => ["admin", "reservation-orders", userId] as const,
  reservationReport: (filters: ReservationFilters) => ["admin", "reservation-report", filters] as const,
};

function createCrudResource<TItem>(
  baseEndpoint: string,
  options: {
    arrayKey?: string;
    updateMethod?: "put" | "post";
    deleteStyle?: "delete" | "destroy_get";
  } = {}
) {
  const { arrayKey, updateMethod = "put", deleteStyle = "delete" } = options;

  return {
    list: async (page = 1, search = ""): Promise<PaginatedResponse<TItem>> => {
      const { data } = await api.get<Record<string, unknown>>(baseEndpoint, {
        params: { page, ...(search ? { search } : {}) },
      });
      if (Array.isArray(data)) {
        return { data: data as TItem[] };
      }
      return extractPaginated<TItem>(data, arrayKey);
    },

    getById: async (id: string | number): Promise<TItem> => {
      const { data } = await api.get<Record<string, unknown>>(`${baseEndpoint}/${id}`);
      return extractEntity<TItem & object>(data);
    },

    create: async (payload: FormData | Record<string, unknown>): Promise<TItem> => {
      const { data } = await api.post<{ data?: TItem } & TItem>(baseEndpoint, payload);
      return data.data ?? data;
    },

    update: async (id: string | number, payload: FormData | Record<string, unknown>): Promise<TItem> => {
      if (updateMethod === "post") {
        const { data } = await api.post<{ data?: TItem } & TItem>(
          `${baseEndpoint}/${id}`,
          payload
        );
        return data.data ?? data;
      }
      const { data } = await api.put<{ data?: TItem } & TItem>(
        `${baseEndpoint}/${id}`,
        payload
      );
      return data.data ?? data;
    },

    destroy: async (id: string | number): Promise<void> => {
      if (deleteStyle === "destroy_get") {
        await api.get(`${baseEndpoint}/destroy/${id}`);
        return;
      }
      await api.delete(`${baseEndpoint}/${id}`);
    },

    multiDelete: async (items: Array<string | number>): Promise<void> => {
      await api.post(`${baseEndpoint}/multi_delete`, { items });
    },
  };
}

/** Wallet charge pages may omit last_page: derive it from total / per_page */
function withLastPage<T>(res: PaginatedResponse<T>): PaginatedResponse<T> {
  const m = res.meta;
  if (!m) return res;
  const derived = Math.max(1, Math.ceil((m.total || 0) / (m.per_page || 15)));
  return { ...res, meta: { ...m, last_page: Math.max(m.last_page || 1, derived) } };
}

export const adminService = {
  managers: createCrudResource<ManagerItem>("/admin/manager", {
    arrayKey: "admins",
    updateMethod: "put",
    deleteStyle: "delete",
  }),
  users: {
    ...createCrudResource<ClientUserItem>("/admin/users", {
      arrayKey: "Item",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    multiDelete: async (items: Array<string | number>): Promise<void> => {
      const fd = new FormData();
      items.forEach((id, idx) => fd.append(`items[${idx}]`, String(id)));
      await api.post("/admin/delete_selected_users", fd);
    },
    getEventHostPass: async (
      id: string | number
    ): Promise<{ name?: string; pass?: string } | null> => {
      const { data } = await api.get<{ Item?: { name?: string; pass?: string } }>(
        `/admin/event_host/item/${id}`
      );
      return data.Item ?? null;
    },
    getUserOrders: async (
      userId: string | number
    ): Promise<{ user?: ClientUserItem; orders: UserOrderItem[]; offers: UserCreateListsResponse["offers"]; currencies: CurrencyItem[] }> => {
      const { data } = await api.get<{
        Item?: ClientUserItem & {
          orders?: UserOrderItem[];
          offers?: UserCreateListsResponse["offers"];
          currencies?: CurrencyItem[];
        };
      }>(`/admin/users/${userId}`);
      return {
        user: data.Item,
        orders: data.Item?.orders ?? [],
        offers: data.Item?.offers ?? [],
        currencies: data.Item?.currencies ?? [],
      };
    },
    getCreateLists: async (): Promise<UserCreateListsResponse> => {
      const { data } = await api.get<UserCreateListsResponse>("/admin/users/create");
      return data;
    },
    saveOrder: async (fd: FormData): Promise<void> => {
      await api.post("/admin/save-order", fd);
    },
    editOrder: async (fd: FormData): Promise<void> => {
      await api.post("/admin/edit-order", fd);
    },
    deleteOrder: async (id: string | number): Promise<void> => {
      await api.get(`/admin/user-invoice/destroy/${id}`);
    },
  },
  assistants: {
    ...createCrudResource<AssistantItem>("/admin/assistant", {
      arrayKey: "assistants",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    getLocations: async (
      userId: string | number,
      page = 1
    ): Promise<PaginatedResponse<AssistantLocationLog>> => {
      const { data } = await api.get<unknown>("/admin/attendance_data", {
        params: { user_id: userId, page },
      });
      return extractPaginated<AssistantLocationLog>(data, "items");
    },
    getAttendanceReport: async (payload: {
      month: string;
      user_id?: string | number;
    }): Promise<AssistantAttendanceReport> => {
      const { data } = await api.post<AssistantAttendanceReport>(
        "/admin/attendance_report",
        payload
      );
      return data;
    },
  },
  attendance: {
    ...createCrudResource<AttendanceRecord>("/admin/attendance", {
      arrayKey: "items",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    getUsersList: async (): Promise<Array<{ id: number; name: string }>> => {
      const { data } = await api.get<{
        scan_employee?: Array<{ id: number; name: string }>;
        items?: Array<{ id: number; name: string }>;
        users?: Array<{ id: number; name: string }>;
      }>("/admin/attendance/users_list");
      return data.scan_employee ?? data.items ?? data.users ?? [];
    },
    getUserAttendance: async (
      userId: string | number,
      page = 1
    ): Promise<{ data: AttendanceRecord[]; meta: PaginatedMeta }> => {
      const { data } = await api.post<{
        items?: {
          current_page: number;
          data: AttendanceRecord[];
          total: number;
          last_page: number;
          per_page: number;
        };
      }>("/admin/attendance/user_attendance", { user_id: userId, page });
      const items = data.items;
      const records = items?.data ?? [];
      return {
        data: records,
        // Laravel may send these as strings; coerce so row numbering math stays numeric
        meta: {
          current_page: Number(items?.current_page) || page,
          last_page: Math.max(1, Number(items?.last_page) || 1),
          per_page: Number(items?.per_page) || records.length || 1,
          total: Number(items?.total) || records.length,
        },
      };
    },
  },
  attendanceData: {
    ...createCrudResource<AttendanceRecord>("/admin/attendance_data", {
      arrayKey: "items",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    getItemById: async (
      id: string | number
    ): Promise<{ id: number; router_ip?: string; locations?: Array<{ lat: number; lng: number }> }> => {
      const { data } = await api.get<{
        item?: { id: number; router_ip?: string; locations?: Array<{ lat: number; lng: number }> };
      }>(`/admin/attendance_data/${id}`);
      return data.item ?? { id: Number(id), router_ip: "", locations: [] };
    },
    updatePut: async (
      id: string | number,
      payload: { router_ip: string; locations: Array<{ lat: number; lng: number }> }
    ): Promise<void> => {
      await api.put(`/admin/attendance_data/${id}`, payload);
    },
  },
  packages: createCrudResource<PackageItem>("/admin/packages", {
    arrayKey: "packages",
    updateMethod: "post",
    deleteStyle: "delete",
  }),
  pricing: {
    ...createCrudResource<PricingItem>("/admin/pricing", {
      arrayKey: "success",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    listWithCurrencies: async (): Promise<{ items: PricingItem[]; currencies: CurrencyItem[] }> => {
      const { data } = await api.get<{ success?: PricingItem[]; currencies?: CurrencyItem[] }>("/admin/pricing");
      return {
        items: data.success ?? [],
        currencies: data.currencies ?? [],
      };
    },
  },
  /** Admin only (the backend answers 403 to other roles) */
  reservations: {
    // destroy: DELETE /admin/reservation/{id}; multiDelete: POST /admin/reservation/multi_delete { items }
    ...createCrudResource<ReservationItem>("/admin/reservation", {
      arrayKey: "Item",
      updateMethod: "post",
      deleteStyle: "delete",
    }),
    /** GET /admin/reservation?page&search&country_id&date_from&date_to → { Item: paginator } */
    list: async (page = 1, search = "", filters: ReservationFilters = {}): Promise<PaginatedResponse<ReservationItem>> => {
      const { data } = await api.get<Record<string, unknown>>("/admin/reservation", {
        params: { page, ...(search ? { search } : {}), ...reservationFilterParams(filters) },
      });
      return extractPaginated<ReservationItem>(data, "Item");
    },
    /** GET /admin/reservation/{id}/edit → { Item } (same shape as show) */
    getForEdit: async (id: string | number): Promise<ReservationItem> => {
      const { data } = await api.get<Record<string, unknown>>(`/admin/reservation/${id}/edit`);
      return extractEntity<ReservationItem>(data, ["Item"]);
    },
    /** POST /admin/reservation (JSON) → { success, Item } */
    create: async (payload: ReservationPayload): Promise<{ success?: string; Item?: ReservationItem }> => {
      const { data } = await api.post<{ success?: string; Item?: ReservationItem }>("/admin/reservation", payload);
      return data;
    },
    /** POST /admin/reservation/{id} (JSON): the backend recomputes every field that comes from the order */
    update: async (id: string | number, payload: ReservationPayload): Promise<{ success?: string; Item?: ReservationItem }> => {
      const { data } = await api.post<{ success?: string; Item?: ReservationItem }>(`/admin/reservation/${id}`, payload);
      return data;
    },
    /** GET /admin/reservation/lists?search&page → { countries, users: paginator of user_type = user } */
    lists: async (
      search = "",
      page = 1
    ): Promise<{ countries: Array<{ id: number; name: string }>; users: PaginatedResponse<ReservationUserOption> }> => {
      const { data } = await api.get<{ countries?: Array<{ id: number; name: string }>; users?: unknown }>("/admin/reservation/lists", {
        params: { page, ...(search ? { search } : {}) },
      });
      return { countries: data.countries ?? [], users: extractPaginated<ReservationUserOption>({ users: data.users }, "users") };
    },
    /** GET /admin/reservation/user-orders?user_id → { orders } */
    userOrders: async (userId: number): Promise<ReservationOrder[]> => {
      const { data } = await api.get<{ orders?: ReservationOrder[] }>("/admin/reservation/user-orders", { params: { user_id: userId } });
      return data.orders ?? [];
    },
    /** GET /admin/reservation/report?country_id&date_from&date_to */
    report: async (filters: ReservationFilters = {}): Promise<ReservationReport> => {
      const { data } = await api.get<ReservationReport>("/admin/reservation/report", { params: reservationFilterParams(filters) });
      return data ?? {};
    },
    sendToPaid: async (payload: {
      reservation_id: number;
      mobile?: string;
      message?: string;
    }): Promise<void> => {
      await api.post("/admin/send_reservation_to_paid", payload);
    },
    sendInfoToUser: async (payload: { reservation_id: number }): Promise<void> => {
      await api.post("/admin/send_reservation_info_to_user", payload);
    },
  },
  currencies: createCrudResource<CurrencyItem>("/admin/currency", {
    arrayKey: "currenies",
    updateMethod: "put",
    deleteStyle: "delete",
  }),
  countries: {
    ...createCrudResource<CountryItem>("/admin/country", {
      arrayKey: "items",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    changeStatus: async (id: string | number): Promise<void> => {
      await api.patch(`/admin/country/change_status/${id}`);
    },
    /** GET /admin/country/time_zones — valid values for country.time_zone */
    timeZones: async (): Promise<string[]> => {
      const { data } = await api.get<{ time_zones?: string[] }>("/admin/country/time_zones");
      return data.time_zones ?? [];
    },
  },
  phoneSettings: {
    ...createCrudResource<PhoneSettingItem>("/admin/phone_setting", {
      arrayKey: "items",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    getCountryLists: async (): Promise<Array<{ id: number; name: string }>> => {
      const { data } = await api.get<{ items?: Array<{ id: number; name: string }> }>(
        "/admin/phone_setting/lists"
      );
      return data.items ?? [];
    },
    changeStatus: async (id: string | number): Promise<void> => {
      await api.patch(`/admin/phone_setting/change_status/${id}`);
    },
  },
 
  payments: {
    listPending: async (page = 1, search = ""): Promise<PaginatedResponse<PaymentMethodItem>> => {
      const { data } = await api.get<Record<string, unknown>>("/admin/pending_payments", {
        params: { page, ...(search ? { search } : {}) },
      });
      return extractPaginated<PaymentMethodItem>(data, "pending_payment");
    },
    listHistory: async (page = 1, search = ""): Promise<PaginatedResponse<PaymentMethodItem>> => {
      const { data } = await api.get<Record<string, unknown>>("/admin/history_payments", {
        params: { page, ...(search ? { search } : {}) },
      });
      return extractPaginated<PaymentMethodItem>(data, "history_payments");
    },
    updateStatus: async (id: number, status: "approve" | "reject"): Promise<void> => {
      await api.put(`/admin/status_payment/${id}`, {}, { params: { is_paid: status } });
    },
  },
  negotiations: {
    ...createCrudResource<NegotiationItem>("/admin/negotation", {
      arrayKey: "negotation",
      updateMethod: "post",
      deleteStyle: "delete",
    }),
    destroy: async (id: string | number): Promise<void> => {
      await api.delete(`/admin/negotation/delete/${id}`);
    },
    getItem: async (id: string | number): Promise<NegotiationDetail> => {
      const { data } = await api.get<NegotiationDetail>(`/admin/negotation/item/${id}`);
      return extractEntity<NegotiationDetail>(data);
    },
    updateStatus: async (id: string | number, fd: FormData): Promise<void> => {
      await api.post(`/admin/negotation/status/${id}`, fd);
    },
  },
  negotiationHistory: {
    list: async (page = 1, search = ""): Promise<PaginatedResponse<NegotiationItem>> => {
      const { data } = await api.get<Record<string, unknown>>("/admin/negotation/history", {
        params: { page, ...(search ? { search } : {}) },
      });
      return extractPaginated<NegotiationItem>(data, "negotation");
    },
    destroy: async (id: number): Promise<void> => {
      await api.delete(`/admin/negotation/delete/${id}`);
    },
  },
  appDesigns: createCrudResource<DesignItem>("/admin/desgins", {
    arrayKey: "Items",
    updateMethod: "post",
    deleteStyle: "delete",
  }),
  webDesigns: createCrudResource<DesignItem>("/admin/web_desgins", {
    arrayKey: "Items",
    updateMethod: "post",
    deleteStyle: "delete",
  }),
  mobileCodes: {
    ...createCrudResource<MobileCodeItem>("/admin/mobile_codes", {
      arrayKey: "Item",
      updateMethod: "put",
      deleteStyle: "delete",
    }),
    getCurrencies: async (): Promise<CurrencyItem[]> => {
      const { data } = await api.get<{ currencies?: CurrencyItem[] }>("/admin/mobile_codes/currencies");
      return data.currencies ?? [];
    },
    multiDelete: async (items: Array<string | number>): Promise<void> => {
      await api.post("/admin/mobile_codes/multi_delete", { items });
    },
  },
  uses: createCrudResource<UseItem>("/admin/uses", {
    arrayKey: "Items",
    updateMethod: "put",
    deleteStyle: "delete",
  }),
  subscribers: {
    ...createCrudResource<SubscriberItem>("/admin/subscribers", {
      arrayKey: "Item",
      deleteStyle: "destroy_get",
    }),
    markSeen: async (id: string | number): Promise<void> => {
      await api.get(`/admin/subscribers/seen/${id}`);
    },
    multiDelete: async (items: Array<string | number>): Promise<void> => {
      await api.post("/admin/subscribers/multi_delete", { items });
    },
  },
  messages: {
    ...createCrudResource<ContactMessageItem>("/admin/messages", {
      arrayKey: "Item",
      deleteStyle: "destroy_get",
    }),
    markSeen: async (id: string | number): Promise<void> => {
      await api.get(`/admin/messages/seen/${id}`);
    },
  },
  settings: {
    get: async (): Promise<SystemSettings> => {
      const { data } = await api.get<Record<string, unknown>>("/admin/setting");
      return extractEntity<SystemSettings>(data, ["Setting", "setting"]);
    },
    update: async (payload: SystemSettings | FormData): Promise<SystemSettings> => {
      const { data } = await api.post<Record<string, unknown>>("/admin/setting", payload);
      return extractEntity<SystemSettings>(data, ["Setting", "setting"]);
    },
  },
  employeeAttendance: {
    /**
     * GET /admin/attendance_list → the employee's own records. `items` is a paginator ({ data: [...] }), which is
     * what the legacy AttendanceEmployee.jsx read (data.items.data || data.data); a plain array is accepted too.
     */
    getList: async (): Promise<AttendanceRecord[]> => {
      const { data } = await api.get<{
        items?: AttendanceRecord[] | { data?: AttendanceRecord[] };
        data?: AttendanceRecord[];
        attendance?: AttendanceRecord[];
      }>("/admin/attendance_list");
      const items = data?.items;
      const rows = Array.isArray(items) ? items : items?.data ?? data?.data ?? data?.attendance;
      return Array.isArray(rows) ? rows : [];
    },
    /** POST /admin/employee_attend (multipart): image, lat, lng */
    checkIn: async (formData: FormData): Promise<{ message?: string }> => {
      const { data } = await api.post<{ message?: string }>("/admin/employee_attend", formData);
      return data;
    },
    /** POST /admin/employee_departure (multipart): attendance_id, second_image, lat, lng */
    checkOut: async (formData: FormData): Promise<{ message?: string }> => {
      const { data } = await api.post<{ message?: string }>(
        "/admin/employee_departure",
        formData
      );
      return data;
    },
  },
  walletCharges: {
    listPending: async (page = 1): Promise<PaginatedResponse<WalletChargeItem>> => {
      const { data } = await api.get<Record<string, unknown>>("/admin/wallet_charges/pending", { params: { page } });
      return withLastPage(extractPaginated<WalletChargeItem>(data, "pending_wallet_charges"));
    },
    listHistory: async (page = 1): Promise<PaginatedResponse<WalletChargeItem>> => {
      const { data } = await api.get<Record<string, unknown>>("/admin/wallet_charges/history", { params: { page } });
      return withLastPage(extractPaginated<WalletChargeItem>(data, "history_wallet_charges"));
    },
    /** approve adds amount to users.wallet; reject needs reject_reason */
    changeStatus: async (
      id: number,
      payload: { status: "approve" } | { status: "reject"; reject_reason: string }
    ): Promise<WalletChargeItem | undefined> => {
      const { data } = await api.put<{ wallet_charge?: WalletChargeItem }>(`/admin/wallet_charges/status/${id}`, payload);
      return data.wallet_charge;
    },
    update: async (id: number, payload: WalletChargeUpdatePayload): Promise<WalletChargeItem | undefined> => {
      const { data } = await api.put<{ wallet_charge?: WalletChargeItem }>(`/admin/wallet_charges/${id}`, payload);
      return data.wallet_charge;
    },
    destroy: async (id: number): Promise<void> => {
      await api.delete(`/admin/wallet_charges/${id}`);
    },
  },
  redeemPoints: {
    get: async (): Promise<RedeemPointsResponse> => {
      const { data } = await api.get<RedeemPointsResponse>("/admin/redeem_points");
      return data;
    },
    upsert: async (payload: { point: number; wallet: Array<{ mony: number; currency_id: number }> }): Promise<RedeemPointItem> => {
      const { data } = await api.post<{ Item: RedeemPointItem }>("/admin/redeem_points", payload);
      return data.Item;
    },
  },
  pointSettings: {
    /** GET /admin/point_settings → { Item } (no Item before the first save) */
    get: async (): Promise<PointSettings | null> => {
      const { data } = await api.get<{ Item?: PointSettings | null }>("/admin/point_settings");
      return data.Item ?? null;
    },
    /** POST /admin/point_settings { make_account, new_user } → { success, Item } (creates or updates the one row) */
    save: async (payload: PointSettingsPayload): Promise<PointSettings | null> => {
      const { data } = await api.post<{ Item?: PointSettings }>("/admin/point_settings", payload);
      return data.Item ?? null;
    },
  },
  dashboard: {
    getOverview: async (): Promise<{
      scan_employees: number;
      employees: number;
      users: number;
      close_event: number;
      current_event: number;
      un_close_event: number;
      deleted_events: number;
      deleted_custom_events: number;
      custom_events: number;
    }> => {
      const { data } = await api.get<{
        scan_employees: number;
        employees: number;
        users: number;
        close_event: number;
        current_event: number;
        un_close_event: number;
        deleted_events: number;
        deleted_custom_events: number;
        custom_events: number;
      }>("/admin/dashboard");
      return data;
    },
  },
};
