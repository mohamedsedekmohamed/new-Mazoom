import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => "/dashboard/reservation" }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin", isHydrated: true, isAuthenticated: true }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { adminService } from "@/services/admin.service";
import { ReservationFormView, validateReservation } from "@/components/reservations/ReservationFormView";
import ReservationsPage from "@/app/(dashboard)/dashboard/reservation/page";

// Samples from the backend doc
const ITEM = {
  id: 25,
  order_id: 104,
  user_id: 55,
  event_name: "حفل زفاف أحمد",
  event_date: "2026-12-20",
  event_address: "قاعة المملكة - الرياض",
  events_count: "250",
  package_price: "1500",
  employee_price: "200.00",
  mobile: "966500000000",
  gender: "male",
  employee_name: "employee1234",
  office_name: "مكتب النور",
  office_rate: "10",
  country_id: 1,
  country_name: "السعودية",
  status: "hold",
  updated_at: "2026-12-24T00:00:00.000000Z",
  country: { id: 1, name: "السعودية" },
  user: { id: 55, name: "أحمد محمد", mobile: "966500000000" },
};
const page = (data: unknown[], extra: Record<string, unknown> = {}) => ({ current_page: 1, data, last_page: 1, per_page: 15, total: data.length, ...extra });
const REPORT = {
  event_user_count: 1250,
  package_price: 15000,
  scan_employee_price: 2000,
  total_price_employee: 3500.5,
  final_price: 9499.5,
  paid_package_price: 12000,
  paid_scan_employee_price: 1500,
  paid_total_price_employee: 3200.25,
  paid_final_price: 7299.75,
  not_paid_package_price: 3000,
  not_paid_scan_employee_price: 500,
  not_paid_total_price_employee: 300.25,
  not_paid_final_price: 2199.75,
};

const calls: { method: string; url: string; params?: Record<string, unknown>; body?: unknown }[] = [];
const originalAdapter = api.defaults.adapter;
function backend({ failWith422 = false } = {}) {
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    const method = (config.method ?? "get").toUpperCase();
    const url = config.url ?? "";
    const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    calls.push({ method, url, params: config.params as Record<string, unknown>, body });
    if (method === "POST" && failWith422 && url === "/admin/reservation") {
      return Promise.reject(
        Object.assign(new Error("422"), {
          isAxiosError: true,
          config,
          response: { status: 422, headers: {}, config, data: { status: false, message: "validation error", errors: { order_id: ["The order id field is required."] } } },
        })
      );
    }
    if (method === "POST") return ok({ success: "تم تخزين البيانات بنجاح", Item: ITEM });
    if (url === "/admin/reservation/lists") {
      const search = (config.params as { search?: string })?.search ?? "";
      const users = [ITEM.user, { id: 56, name: "سارة علي", mobile: "966511111111" }].filter((u) => !search || u.name.includes(search));
      return ok({ countries: [{ id: 1, name: "السعودية" }, { id: 2, name: "الكويت" }], users: page(users, { last_page: 2 }) });
    }
    if (url === "/admin/reservation/user-orders") {
      const id = (config.params as { user_id: number }).user_id;
      return ok({ orders: id === 55 ? [{ id: 104, order_date: "2026-12-18T14:30:00.000000Z", total: "1500", operation_date: "2026-12-18", type: "package" }, { id: 105, total: "900", operation_date: "2026-12-19", type: "package" }] : [] });
    }
    if (url === "/admin/reservation/report") return ok(REPORT);
    if (url === "/admin/reservation/25/edit") return ok({ Item: ITEM });
    if (url === "/admin/reservation") return ok({ Item: page([ITEM]) });
    return ok({});
  };
}
const wrap = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>{ui}</LocaleProvider>
    </QueryClientProvider>
  );
const posts = () => calls.filter((c) => c.method === "POST");
const gets = (url: string) => calls.filter((c) => c.method === "GET" && c.url === url);

beforeEach(() => {
  calls.length = 0;
  push.mockClear();
  vi.mocked(toast.error).mockClear();
  localStorage.clear();
  backend();
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

describe("adminService.reservations (doc)", () => {
  it("list sends search, country and the event-date range; empty filters are left out", async () => {
    const res = await adminService.reservations.list(2, "معزوم", { countryId: "1", dateFrom: "2026-12-01", dateTo: "2026-12-31" });
    expect(calls.at(-1)).toMatchObject({ url: "/admin/reservation", params: { page: 2, search: "معزوم", country_id: "1", date_from: "2026-12-01", date_to: "2026-12-31" } });
    expect(res.data[0]!.id).toBe(25);
    await adminService.reservations.list(1, "", {});
    expect(calls.at(-1)!.params).toEqual({ page: 1 });
  });

  it("creates and updates with JSON, deletes many with multi_delete, and reads the edit data", async () => {
    await adminService.reservations.create({ order_id: 104, employee_price: 200, office_name: "مكتب النور", office_rate: "10" });
    await adminService.reservations.update(25, { order_id: 104, employee_price: 250, office_name: null, office_rate: null });
    await adminService.reservations.multiDelete([25, 26, 27]);
    expect(posts()).toEqual([
      { method: "POST", url: "/admin/reservation", params: undefined, body: { order_id: 104, employee_price: 200, office_name: "مكتب النور", office_rate: "10" } },
      { method: "POST", url: "/admin/reservation/25", params: undefined, body: { order_id: 104, employee_price: 250, office_name: null, office_rate: null } },
      { method: "POST", url: "/admin/reservation/multi_delete", params: undefined, body: { items: [25, 26, 27] } },
    ]);
    expect(await adminService.reservations.getForEdit(25)).toMatchObject({ id: 25, order_id: 104 });
  });

  it("reads the lists (with the users' paging), a user's orders and the report", async () => {
    const lists = await adminService.reservations.lists("أحمد", 1);
    expect(lists.countries).toHaveLength(2);
    expect(lists.users.data.map((u) => u.name)).toEqual(["أحمد محمد"]);
    expect(lists.users.meta?.last_page).toBe(2);
    expect((await adminService.reservations.userOrders(55)).map((o) => o.id)).toEqual([104, 105]);
    expect(calls.at(-1)).toMatchObject({ url: "/admin/reservation/user-orders", params: { user_id: 55 } });
    expect((await adminService.reservations.report({ countryId: "1" })).final_price).toBe(9499.5);
    expect(calls.at(-1)).toMatchObject({ url: "/admin/reservation/report", params: { country_id: "1" } });
  });
});

describe("reservation form", () => {
  it("validates like the backend: customer, order and employee price required; office rate required with an office name", () => {
    const base = { user: { id: 55, name: "أحمد" }, orderId: 104, employeePrice: "200", officeName: "", officeRate: "" };
    expect(validateReservation(base)).toEqual({});
    expect(validateReservation({ ...base, user: null, orderId: null, employeePrice: "" })).toEqual({
      user: "اختر العميل",
      order_id: "اختر الطلب",
      employee_price: "أدخل سعر الموظف",
    });
    expect(validateReservation({ ...base, officeName: "مكتب النور" })).toEqual({ office_rate: "نسبة المكتب مطلوبة عند كتابة اسم المكتب" });
  });

  it("adds a reservation: search the customer, pick an order, fill the employee and office", async () => {
    wrap(<ReservationFormView />);
    fireEvent.change(await screen.findByRole("searchbox", { name: "ابحث عن العميل بالاسم أو الجوال" }), { target: { value: "أحمد" } });
    await waitFor(() => expect(gets("/admin/reservation/lists").at(-1)?.params).toMatchObject({ search: "أحمد" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: /سارة علي/ })).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: /أحمد محمد/ }));
    fireEvent.click(await screen.findByRole("radio", { name: /طلب #104/ }));

    fireEvent.change(screen.getByLabelText(/سعر الموظف/), { target: { value: "200" } });
    fireEvent.change(screen.getByLabelText("اسم المكتب"), { target: { value: "مكتب النور" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ" }));
    expect(await screen.findByText("نسبة المكتب مطلوبة عند كتابة اسم المكتب")).toBeTruthy();
    expect(posts()).toHaveLength(0);

    fireEvent.change(screen.getByLabelText(/نسبة المكتب/), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ" }));
    await waitFor(() =>
      expect(posts()).toEqual([{ method: "POST", url: "/admin/reservation", params: undefined, body: { order_id: 104, employee_price: 200, office_name: "مكتب النور", office_rate: "10" } }])
    );
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/reservation"));
  });

  it("changing the customer clears the chosen order", async () => {
    wrap(<ReservationFormView />);
    fireEvent.click(await screen.findByRole("button", { name: /أحمد محمد/ }));
    fireEvent.click(await screen.findByRole("radio", { name: /طلب #104/ }));
    fireEvent.click(screen.getByRole("button", { name: "تغيير" }));
    fireEvent.click(await screen.findByRole("button", { name: /سارة علي/ }));
    expect(await screen.findByText("لا توجد طلبات لهذا العميل")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/سعر الموظف/), { target: { value: "200" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ" }));
    expect(await screen.findByText("اختر الطلب")).toBeTruthy();
    expect(posts()).toHaveLength(0);
  });

  it("shows the backend's field error under its field", async () => {
    backend({ failWith422: true });
    wrap(<ReservationFormView />);
    fireEvent.click(await screen.findByRole("button", { name: /أحمد محمد/ }));
    fireEvent.click(await screen.findByRole("radio", { name: /طلب #104/ }));
    fireEvent.change(screen.getByLabelText(/سعر الموظف/), { target: { value: "200" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ" }));
    expect(await screen.findByText("The order id field is required.")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("edits: starts from the saved reservation and saves with POST /admin/reservation/{id}", async () => {
    wrap(<ReservationFormView id="25" />);
    expect(await screen.findByText("أحمد محمد")).toBeTruthy();
    expect(gets("/admin/reservation/25/edit")).toHaveLength(1);
    expect(((await screen.findByRole("radio", { name: /طلب #104/ })) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText(/سعر الموظف/) as HTMLInputElement).value).toBe("200");
    expect((screen.getByLabelText("اسم المكتب") as HTMLInputElement).value).toBe("مكتب النور");
    // the fields the backend fills are shown read-only
    expect(screen.getByText("حفل زفاف أحمد")).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/سعر الموظف/), { target: { value: "250" } });
    fireEvent.change(screen.getByLabelText("اسم المكتب"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ" }));
    await waitFor(() =>
      expect(posts()).toEqual([{ method: "POST", url: "/admin/reservation/25", params: undefined, body: { order_id: 104, employee_price: 250, office_name: null, office_rate: null } }])
    );
  });
});

describe("reservation form: saved order not in the customer's list", () => {
  it("still shows the saved order as chosen", async () => {
    const original = api.defaults.adapter!;
    api.defaults.adapter = async (config) =>
      config.url === "/admin/reservation/25/edit"
        ? { data: { Item: { ...ITEM, order_id: 999 } }, status: 200, statusText: "OK", headers: {}, config }
        : (original as (c: typeof config) => Promise<never>)(config);
    wrap(<ReservationFormView id="25" />);
    expect(((await screen.findByRole("radio", { name: /طلب #999/ })) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole("radio", { name: /طلب #104/ })).toBeTruthy();
  });
});

describe("/dashboard/reservation", () => {
  it("shows the financial report and sends the same filters to the report and the list", async () => {
    wrap(<ReservationsPage />);
    const report = await screen.findByRole("region", { name: "التقرير المالي للحجوزات" });
    await waitFor(() => expect(within(report).getByText("9,499.5")).toBeTruthy());
    expect(within(report).getByText("7,299.75")).toBeTruthy();
    expect(within(report).getByText("2,199.75")).toBeTruthy();
    expect(within(report).getByText("1,250")).toBeTruthy();
    expect(await screen.findByText("حفل زفاف أحمد")).toBeTruthy();

    fireEvent.change(await screen.findByLabelText("الدولة"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("تاريخ المناسبة من"), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText("تاريخ المناسبة إلى"), { target: { value: "2026-12-31" } });
    const expected = { country_id: "1", date_from: "2026-12-01", date_to: "2026-12-31" };
    await waitFor(() => expect(gets("/admin/reservation/report").at(-1)?.params).toEqual(expected));
    await waitFor(() => expect(gets("/admin/reservation").at(-1)?.params).toMatchObject({ page: 1, ...expected }));

    fireEvent.click(screen.getByRole("button", { name: "مسح الفلاتر" }));
    await waitFor(() => expect(gets("/admin/reservation/report").at(-1)?.params).toEqual({}));
  });
});
