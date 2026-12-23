import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin" }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { eventsService } from "@/services/events.service";
import { EventListView } from "@/components/events/EventListView";

// GET /admin/events/employees_list, as in the backend doc
const EMPLOYEES = {
  employee: [{ id: 12, name: "سارة علي", mobile: "511111111", user_type: "employee" }],
  scan_employee: [{ id: 25, name: "أحمد محمد", mobile: "500000000", user_type: "scan_employee" }],
};

const gets: { url: string; params: Record<string, unknown> }[] = [];
const originalAdapter = api.defaults.adapter;
function backend({ employeesStatus = 200 }: { employeesStatus?: number } = {}) {
  api.defaults.adapter = async (config) => {
    gets.push({ url: config.url!, params: { ...(config.params as Record<string, unknown>) } });
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    if (config.url === "/admin/events/employees_list") {
      if (employeesStatus !== 200) {
        return Promise.reject(
          Object.assign(new Error("Forbidden"), { isAxiosError: true, config, response: { status: employeesStatus, data: {}, headers: {}, config } })
        );
      }
      return ok(EMPLOYEES);
    }
    if (config.url === "/admin/phone_setting/lists") return ok({ items: [{ id: 1, name: "الكويت" }] });
    return ok({ Items: { data: [], current_page: 1, last_page: 1, total: 0, per_page: 15 } });
  };
}
const listCalls = () => gets.filter((g) => g.url.startsWith("/admin/events/all_") || g.url === "/admin/events/support_events");
const lastList = () => listCalls().at(-1)!;

const renderList = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <EventListView scope="all" title="مناسباتي" basePath="/dashboard/all-event" />
      </LocaleProvider>
    </QueryClientProvider>
  );

beforeEach(() => {
  localStorage.clear();
  gets.length = 0;
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

describe("eventsService employee filters", () => {
  it("sends assistant_id and scan_assistant_id on every tab, deleted included, and leaves them out when empty", async () => {
    backend();
    await eventsService.getEvents({ tab: "deleted", page: 1, countryId: 1, assistantId: 12, scanAssistantId: 25 });
    expect(lastList()).toEqual({ url: "/admin/events/all_deleted_events", params: { page: 1, assistant_id: 12, scan_assistant_id: 25 } });

    await eventsService.getEvents({ tab: "support", page: 2, assistantId: "12" });
    expect(lastList()).toEqual({ url: "/admin/events/support_events", params: { page: 2, assistant_id: "12" } });

    await eventsService.getEvents({ tab: "upcoming", page: 1, assistantId: "", scanAssistantId: "" });
    expect(lastList()).toEqual({ url: "/admin/events/all_events", params: { page: 1 } });
  });

  it("reads the two lists from employees_list", async () => {
    backend();
    const lists = await eventsService.getEmployeesFilterList();
    expect(lists.employees.map((e) => e.name)).toEqual(["سارة علي"]);
    expect(lists.scanEmployees.map((e) => e.name)).toEqual(["أحمد محمد"]);
  });
});

describe("مناسباتي filters", () => {
  it("filters by company employee and door employee, back to page 1, and keeps the filters when switching tabs", async () => {
    backend();
    renderList();
    const employee = await screen.findByRole("combobox", { name: "تصفية حسب موظف الشركة" });
    const scan = screen.getByRole("combobox", { name: "تصفية حسب موظف دخول المناسبة" });
    expect(within(employee).getAllByRole("option").map((o) => o.textContent)).toEqual(["كل موظفي الشركة", "سارة علي"]);
    expect(within(scan).getAllByRole("option").map((o) => o.textContent)).toEqual(["كل موظفي الدخول", "أحمد محمد"]);

    fireEvent.change(employee, { target: { value: "12" } });
    await waitFor(() => expect(lastList().params).toMatchObject({ page: 1, assistant_id: "12" }));
    expect(lastList().params).not.toHaveProperty("scan_assistant_id");

    fireEvent.change(scan, { target: { value: "25" } });
    await waitFor(() => expect(lastList().params).toMatchObject({ assistant_id: "12", scan_assistant_id: "25" }));
    expect(lastList().url).toBe("/admin/events/all_events");

    fireEvent.click(screen.getByRole("button", { name: "المحذوفة" }));
    await waitFor(() => expect(lastList().url).toBe("/admin/events/all_deleted_events"));
    expect(lastList().params).toMatchObject({ page: 1, assistant_id: "12", scan_assistant_id: "25" });

    // back to "all": the filter is dropped from the request
    fireEvent.change(screen.getByRole("combobox", { name: "تصفية حسب موظف الشركة" }), { target: { value: "" } });
    await waitFor(() => expect(lastList().params).not.toHaveProperty("assistant_id"));
  });

  it("hides the employee filters when the list isn't available to this account", async () => {
    backend({ employeesStatus: 403 });
    renderList();
    await screen.findByRole("combobox", { name: "تصفية حسب الدولة" });
    await waitFor(() => expect(gets.some((g) => g.url === "/admin/events/employees_list")).toBe(true));
    expect(screen.queryByRole("combobox", { name: "تصفية حسب موظف الشركة" })).toBeNull();
    expect(screen.queryByRole("combobox", { name: "تصفية حسب موظف دخول المناسبة" })).toBeNull();
  });
});
