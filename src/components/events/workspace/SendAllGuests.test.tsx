import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin", isHydrated: true, isAuthenticated: true }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }) }));

import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { sendEventsService } from "@/services/sendEvents.service";
import { SendBroadcastTab } from "@/components/events/workspace/SendBroadcastTab";

const GUESTS = [
  { id: 101, name: "نوف العنزان", mobile: "966597560634", users_count: 2, status: "hold" },
  { id: 102, name: "ريم متعب", mobile: "966532323293", users_count: 1, status: "delivered" },
];
const posts: { url: string; body: unknown }[] = [];
const listParams: Record<string, unknown>[] = [];
const formEntries = (body: unknown) => (body instanceof FormData ? Object.fromEntries([...body.entries()].map(([k, v]) => [k, typeof v === "string" ? v : "[file]"])) : body);
const originalAdapter = api.defaults.adapter;
beforeEach(() => {
  posts.length = 0;
  listParams.length = 0;
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    const url = config.url ?? "";
    if (config.method === "post") {
      posts.push({ url, body: typeof config.data === "string" ? JSON.parse(config.data) : formEntries(config.data) });
      return ok({ message: "" });
    }
    if (url === "/admin/events/phones_lists") return ok({ data: [{ id: 7, country_name: "السعودية", phone_numer_id: "1234", phone_number: "966500000000" }] });
    if (url.endsWith("/send-events")) {
      listParams.push({ ...(config.params as Record<string, unknown>) });
      // 45 guests (12 of them delivered), 2 shown on this page
      const total = (config.params as { status?: string }).status === "delivered" ? 12 : 45;
      return ok({ Item: { file: null, title: "حفل" }, event_users: { data: GUESTS, current_page: 1, last_page: 3, total, per_page: 15 } });
    }
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderTab = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <SendBroadcastTab eventId="2437" />
      </LocaleProvider>
    </QueryClientProvider>
  );
const dialog = (title: string | RegExp) => screen.getAllByRole("heading", { name: title }).at(-1)!.closest<HTMLElement>('[role="dialog"]')!;
const choosePhone = async () => {
  await screen.findAllByText(/966500000000/);
  const phone = screen.getAllByRole("combobox").find((s) => within(s).queryByText(/966500000000/))!;
  fireEvent.change(phone, { target: { value: "7" } });
};
const selectAll = async (label = "تحديد كل المدعوين (45)") => fireEvent.click(await screen.findByRole("button", { name: label }));

describe("bulk APIs with all=true (service)", () => {
  const all = { all: true as const, eventId: "2437", status: "delivered" as const };
  it("sends all + event_id [+ status] instead of users, on each of the supported endpoints", async () => {
    await sendEventsService.sendNewFormat("2437", "image", true, all);
    await sendEventsService.sendMeta("2437", "pdf", "7", { all: true, eventId: "2437" });
    await sendEventsService.sendCongratulations("2437", "old", "7", all);
    await sendEventsService.sendCustomMessage({ eventId: "2437", mode: "new", type: "image", phoneSettingId: "7", message: "تنويه", users: all });
    await sendEventsService.sendCustomMedia("image", new File(["x"], "a.png", { type: "image/png" }), all, ["1", "2", "3", "4", "5"]);
    await sendEventsService.sendReminder({ eventId: "2437", mode: "old", message: "نذكركم", date: "2027-01-10", time: "20:00", phoneSettingId: "7", ids: all });
    await sendEventsService.deleteUsers(all);
    expect(posts).toEqual([
      { url: "/admin/new-send-event-invitation", body: { event_id: "2437", file_type: "image", new_design: true, all: true, status: "delivered" } },
      { url: "/admin/send_event_users", body: { event_id: "2437", type: "pdf", phone_setting_id: "7", all: true } },
      { url: "/admin/send-congratulation-messages", body: { sending_type: "old_send", event_id: "2437", phone_setting_id: "7", all: "1", status: "delivered" } },
      { url: "/admin/send-custom-message", body: { message: "تنويه", event_id: "2437", sending_type: "new_send", type: "image", phone_setting_id: "7", all: "1", status: "delivered" } },
      { url: "/admin/send-custom-media-message", body: { type: "image", file: "[file]", all: "1", event_id: "2437", status: "delivered", param1: "1", param2: "2", param3: "3", param4: "4", param5: "5" } },
      { url: "/admin/remember-users-to-event", body: { sending_type2: "old_send", message2: "نذكركم", event_id: "2437", date: "2027-01-10", time: "20:00", phone_setting_id: "7", all: "1", status: "delivered" } },
      { url: "/admin/delete_selected_event_users", body: { all: "1", event_id: "2437", status: "delivered" } },
    ]);
  });

  it("is unchanged with a users list", async () => {
    await sendEventsService.sendNewFormat("2437", "image", false, [{ id: 101, users_count: 2 }]);
    await sendEventsService.sendCongratulations("2437", "new", "7", [101]);
    await sendEventsService.deleteUsers([101, 102]);
    expect(posts).toEqual([
      { url: "/admin/new-send-event-invitation", body: { event_id: "2437", file_type: "image", new_design: false, users: [{ id: 101, users_count: 2 }] } },
      { url: "/admin/send-congratulation-messages", body: { sending_type: "new_send", event_id: "2437", phone_setting_id: "7", "users[0][id]": "101" } },
      { url: "/admin/delete_selected_event_users", body: { "users[0][id]": "101", "users[1][id]": "102" } },
    ]);
  });
});

describe("send tab: كل المدعوين", () => {
  it("selects every guest of the event and sends the old design to all of them, not this page only", async () => {
    renderTab();
    await selectAll();
    expect(screen.getByRole("status").textContent).toContain("كل المدعوين (45)");
    // the page shows as checked
    expect((screen.getByRole("checkbox", { name: "Select row 101" }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "التصميم القديم (45)" }));
    const d = dialog("إرسال بالتصميم القديم");
    expect(d.textContent).toContain("كل المدعوين (45)");
    fireEvent.click(within(d).getAllByRole("button").find((b) => b.textContent === "صورة")!);
    await waitFor(() => expect(posts).toEqual([{ url: "/admin/new-send-event-invitation", body: { event_id: "2437", file_type: "image", new_design: false, all: true } }]));
    // done: back to no selection
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  });

  it("narrows to the filtered status, and disables the actions whose APIs don't take all", async () => {
    renderTab();
    const status = await screen.findByRole("combobox", { name: "حالة الدعوة" });
    fireEvent.change(status, { target: { value: "delivered" } });
    await selectAll("تحديد كل المدعوين بحالة «تم التسليم» (12)");
    for (const name of ["رسالة تأكيد", "دعوة بالرابط", "💒 رسالة زفاف", "التذكير بالصورة"]) {
      expect((screen.getByRole("button", { name }) as HTMLButtonElement).disabled).toBe(true);
    }
    await choosePhone();
    fireEvent.click(screen.getByRole("button", { name: "تهنئة" }));
    fireEvent.click(within(dialog("اختر نوع الإرسال")).getByRole("button", { name: "إرسال جديد" }));
    await waitFor(() =>
      expect(posts).toEqual([
        { url: "/admin/send-congratulation-messages", body: { sending_type: "new_send", event_id: "2437", phone_setting_id: "7", all: "1", status: "delivered" } },
      ])
    );
  });

  it("deletes every guest only after a clear warning", async () => {
    renderTab();
    await selectAll();
    fireEvent.click(screen.getByRole("button", { name: "حذف" }));
    expect(screen.getByText(/هل تريد حذف كل المدعوين \(45\) في المناسبة نهائياً/)).toBeTruthy();
    const confirm = screen.getAllByRole("button").filter((b) => /^حذف$|تأكيد الحذف|نعم/.test(b.textContent ?? "")).at(-1)!;
    fireEvent.click(confirm);
    await waitFor(() => expect(posts).toEqual([{ url: "/admin/delete_selected_event_users", body: { all: "1", event_id: "2437" } }]));
  });

  it("sends the date reminder to all with all=1 and no users", async () => {
    renderTab();
    await choosePhone();
    await selectAll();
    fireEvent.click(screen.getByRole("button", { name: "تذكير" }));
    fireEvent.click(within(dialog("اختر نوع الإرسال")).getByRole("button", { name: "إرسال قديم" }));
    const form = dialog(/^تذكير/);
    expect(form.textContent).toContain("كل المدعوين (45)");
    fireEvent.change(within(form).getByLabelText("نص الرسالة"), { target: { value: "نذكركم" } });
    fireEvent.change(within(form).getByLabelText("التاريخ"), { target: { value: "2027-01-10" } });
    fireEvent.change(within(form).getByLabelText("الوقت"), { target: { value: "20:00" } });
    fireEvent.click(within(form).getByRole("button", { name: "إرسال (45)" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toEqual({
      url: "/admin/remember-users-to-event",
      body: { sending_type2: "old_send", message2: "نذكركم", event_id: "2437", date: "2027-01-10", time: "20:00", phone_setting_id: "7", all: "1" },
    });
  });

  it("isn't offered while searching or filtering by QR, and a filter change or unchecking a row ends it", async () => {
    renderTab();
    await selectAll();
    // unchecking one row: back to picking rows (the rest of the page stays picked)
    fireEvent.click(screen.getByRole("checkbox", { name: "Select row 101" }));
    expect(screen.queryByRole("status")).toBeNull();
    expect((screen.getByRole("checkbox", { name: "Select row 101" }) as HTMLInputElement).checked).toBe(false);

    await selectAll();
    fireEvent.change(screen.getByLabelText("بحث"), { target: { value: "نوف" } });
    expect(screen.queryByRole("status")).toBeNull();
    await waitFor(() => expect(listParams.at(-1)).toMatchObject({ search: "نوف" }));
    expect(screen.queryByRole("button", { name: /تحديد كل المدعوين/ })).toBeNull();

    fireEvent.change(screen.getByLabelText("بحث"), { target: { value: "" } });
    fireEvent.change(screen.getByRole("combobox", { name: "حالة QR" }), { target: { value: "true" } });
    await waitFor(() => expect(listParams.at(-1)).toMatchObject({ qr_sent: "true" }));
    expect(screen.queryByRole("button", { name: /تحديد كل المدعوين/ })).toBeNull();
  });
});
