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

const gets: { url: string; method: string; params: Record<string, unknown>; data?: unknown }[] = [];
const originalAdapter = api.defaults.adapter;
let listRows: Record<string, unknown>[] = [];
function backend({ employeesStatus = 200 }: { employeesStatus?: number } = {}) {
  api.defaults.adapter = async (config) => {
    gets.push({ url: config.url!, method: config.method!, params: { ...(config.params as Record<string, unknown>) }, data: config.data });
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
    if (/\/(all_\w+|support_events)$/.test(config.url!)) {
      return ok({ Items: { data: listRows, current_page: 1, last_page: 1, total: listRows.length, per_page: 20 } });
    }
    return ok({ success: "ok" });
  };
}
const listCalls = () => gets.filter((g) => /\/(all_\w+|support_events)$/.test(g.url));
const lastList = () => {
  const { url, params } = listCalls().at(-1)!;
  return { url, params };
};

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
  listRows = [];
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
  it("filters by company employee and event date, back to page 1, and keeps the filters when switching tabs", async () => {
    backend();
    renderList();
    const employee = await screen.findByRole("combobox", { name: "تصفية حسب موظف الشركة" });
    expect(within(employee).getAllByRole("option").map((o) => o.textContent)).toEqual(["كل موظفي الشركة", "سارة علي"]);
    // the door employee filter was replaced by the date
    expect(screen.queryByRole("combobox", { name: "تصفية حسب موظف دخول المناسبة" })).toBeNull();
    const date = screen.getByLabelText("تصفية حسب تاريخ المناسبة");

    fireEvent.change(employee, { target: { value: "12" } });
    await waitFor(() => expect(lastList().params).toMatchObject({ page: 1, assistant_id: "12" }));
    expect(lastList().params).not.toHaveProperty("date");

    fireEvent.change(date, { target: { value: "2026-09-22" } });
    await waitFor(() => expect(lastList().params).toMatchObject({ page: 1, assistant_id: "12", date: "2026-09-22" }));
    expect(lastList().url).toBe("/admin/events/new_send/all_events");

    fireEvent.click(screen.getByRole("button", { name: "المحذوفة" }));
    await waitFor(() => expect(lastList().url).toBe("/admin/events/new_send/all_deleted_events"));
    expect(lastList().params).toMatchObject({ page: 1, assistant_id: "12", date: "2026-09-22" });

    // clearing: dropped from the request
    fireEvent.click(screen.getByRole("button", { name: "إلغاء فلتر التاريخ" }));
    await waitFor(() => expect(lastList().params).not.toHaveProperty("date"));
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

describe("events split by sending_type (new_send / old_send)", () => {
  it("lists, adds, edits, deletes and changes status on the group's own addresses; the old ones without a group", async () => {
    backend();
    await eventsService.getEvents({ tab: "current", page: 1, sendingType: "old_send" });
    expect(lastList().url).toBe("/admin/events/old_send/all_current_events");
    await eventsService.getEvents({ tab: "support", page: 1, sendingType: "new_send" });
    expect(lastList().url).toBe("/admin/events/new_send/support_events");
    await eventsService.getEvents({ tab: "expired", page: 1, sendingType: null });
    expect(lastList().url).toBe("/admin/events/all_closed_events");

    gets.length = 0;
    await eventsService.createEvent(new FormData(), "new_send");
    await eventsService.createEvent(new FormData(), null);
    await eventsService.updateEvent(7, new FormData(), "old_send");
    await eventsService.updateEvent(8, new FormData(), null);
    await eventsService.deleteEvent(7, false, "old_send");
    await eventsService.deleteEvent(7, true, "old_send");
    await eventsService.deleteEvent(8, false, null);
    await eventsService.deleteSelectedEvents([1, 2], false, "new_send");
    await eventsService.deleteSelectedEvents([1, 2], true, "new_send");
    await eventsService.deleteSelectedEvents([3], true, null);
    await eventsService.closeEvent(7, "old_send");
    await eventsService.moveToCurrentEvent(7, "new_send");
    await eventsService.restoreEvent(7, "new_send");
    await eventsService.closeEvent(8, null);
    await eventsService.restoreEvent(8);
    expect(gets.map((g) => `${g.method.toUpperCase()} ${g.url}`)).toEqual([
      "POST /admin/events/new_send",
      "POST /admin/events",
      "POST /admin/events/old_send/7",
      "POST /admin/events/8",
      "GET /admin/events/old_send/destroy/7",
      "DELETE /admin/events/old_send/delete_event/7",
      "GET /admin/events/destroy/8",
      "POST /admin/events/new_send/delete_items",
      "POST /admin/events/new_send/multi_delete",
      "POST /admin/events/multi_delete",
      "GET /admin/events/old_send/close-event/7",
      "GET /admin/events/new_send/current-event/7",
      "GET /admin/events/new_send/un-close-event/7",
      "GET /admin/close-event/8",
      "GET /admin/un-close-event/8",
    ]);
  });

  it("opens on إرسال لينك, switches sections back to page 1, and the add link carries the section", async () => {
    backend();
    renderList();
    await waitFor(() => expect(lastList().url).toBe("/admin/events/new_send/all_events"));
    expect(screen.getByRole("button", { name: "إرسال لينك" }).getAttribute("aria-pressed")).toBe("true");
    expect(document.querySelector('a[href="/dashboard/all-event/add?sending_type=new_send"]')).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "إرسال ميتا" }));
    await waitFor(() => expect(lastList().url).toBe("/admin/events/old_send/all_events"));
    expect(lastList().params).toMatchObject({ page: 1 });
    expect(document.querySelector('a[href="/dashboard/all-event/add?sending_type=old_send"]')).not.toBeNull();
    expect(localStorage.getItem("eventSendingTab")).toBe("old_send");

    fireEvent.click(screen.getByRole("button", { name: "الكل" }));
    await waitFor(() => expect(lastList().url).toBe("/admin/events/all_events"));
    expect(document.querySelector('a[href="/dashboard/all-event/add"]')).not.toBeNull();
  });

  it("in الكل, shows each row's section and sends its actions to that section (old addresses for events without one)", async () => {
    localStorage.setItem("eventSendingTab", "all");
    listRows = [
      { id: 7, title: "حفل ميتا", date: "2027-01-10", sending_type: "old_send" },
      { id: 8, title: "حفل قديم", date: "2027-01-11", sending_type: "not_available" },
    ];
    backend();
    renderList();
    const metaRow = (await screen.findByText("حفل ميتا")).closest("tr")!;
    const oldRow = screen.getByText("حفل قديم").closest("tr")!;
    expect(within(metaRow).getByText("إرسال ميتا")).toBeTruthy();
    expect(within(oldRow).getByText("غير محدد")).toBeTruthy();

    fireEvent.click(within(metaRow).getByTitle("تحويل إلى المناسبات الحالية"));
    await waitFor(() => expect(gets.some((g) => g.url === "/admin/events/old_send/current-event/7")).toBe(true));
    fireEvent.click(within(oldRow).getByTitle("تحويل إلى المناسبات الحالية"));
    await waitFor(() => expect(gets.some((g) => g.url === "/admin/current-event/8")).toBe(true));

    fireEvent.click(within(metaRow).getByTitle("حذف"));
    const dialog = (await screen.findAllByRole("dialog")).at(-1)!;
    fireEvent.click(within(dialog).getByRole("button", { name: /حذف/ }));
    await waitFor(() => expect(gets.some((g) => g.url === "/admin/events/old_send/destroy/7")).toBe(true));
  });
});
