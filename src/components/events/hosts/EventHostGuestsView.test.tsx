import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";

vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }),
}));
let role = "admin";
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role, isHydrated: true, isAuthenticated: true }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { EventHostGuestsView } from "@/components/events/hosts/EventHostGuestsView";

const GUEST = {
  id: 77,
  name: "المكرمة/ حنان العصيمي",
  mobile: "96597552021",
  users_count: 3,
  accept_count: 1,
  scan_count: 0,
  status: "delivered",
  code: "abc123",
  phone_number: "+965 9884 0907",
  qr_image: { qr_link: "https://mazoom.online/qr/77.png" },
};

type Call = { method: string; url: string; params?: Record<string, unknown>; body?: unknown };
let calls: Call[] = [];
const originalAdapter = api.defaults.adapter;

beforeEach(() => {
  calls = [];
  role = "admin";
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.success).mockClear();
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    calls.push({ method: config.method!, url: config.url!, params: config.params, body });
    const ok = (data: unknown) => ({ data, status: 200, statusText: "", headers: {}, config });
    switch (config.url) {
      case "/admin/event_host/users":
        return ok({ event_user: { data: [GUEST], current_page: 1, last_page: 1, total: 1 } });
      case "/admin/event_host/report":
        return ok({ invitees: 1 });
      case "/admin/events/phones_lists":
        return ok({ data: [{ id: 11, country_name: "الكويت", phone_numer_id: "6123", phone_number: "+965 9884 0907" }] });
      case "/admin/events/2571":
        return ok({ event: { id: 2571, title: "زفاف", file: "https://mazoom.online/files/invite.jpg" } });
      default:
        return ok({ message: "تم" });
    }
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <EventHostGuestsView eventId="2571" hostId="3373" />
      </LocaleProvider>
    </QueryClientProvider>
  );
const dialogTitled = (title: string) => screen.getByRole("heading", { name: title }).closest('[role="dialog"]') as HTMLElement;

async function openMenu() {
  fireEvent.click(await screen.findByTitle("التحكم"));
  return dialogTitled(`التحكم — ${GUEST.name}`);
}
async function pickPhone() {
  const phone = await screen.findByRole("option", { name: /الكويت/ });
  fireEvent.change(phone.closest("select")!, { target: { value: "11" } });
}
/** Opens the menu and presses one of its actions */
async function action(label: string) {
  const menu = await openMenu();
  fireEvent.click(within(menu).getByRole("button", { name: label }));
}
const confirmIn = async (title: string) => fireEvent.click(within(await waitFor(() => dialogTitled(title))).getByRole("button", { name: "تأكيد" }));

describe("host guests — row menu matches the event's send tab", () => {
  it("offers every action of the send tab, in the same groups", async () => {
    renderView();
    const menu = await openMenu();
    const groups = within(menu)
      .getAllByText(/^(إرسالات جديدة|عمليات الإرسال|الإجراءات والرسائل|أدوات إضافية)$/)
      .map((g) => ({
        title: g.textContent,
        items: within(g.parentElement as HTMLElement)
          .getAllByRole("button")
          .map((b) => b.textContent),
      }));
    expect(groups).toEqual([
      { title: "إرسالات جديدة", items: ["تهنئة جديدة", "رد اعتذار", "تغيير الحالة", "إرسال فلو"] },
      { title: "عمليات الإرسال", items: ["QR أساسي", "QR جديد", "تنزيل QR", "دعوة لينك", "الموقع", "تذكير", "التذكير بالصورة"] },
      { title: "الإجراءات والرسائل", items: ["قبول", "رفض", "تهنئة", "اعتذار", "رسالة تأكيد"] },
      { title: "أدوات إضافية", items: ["دخول", "تحقق QR", "الرابط", "تفاصيل", "زفاف"] },
    ]);
  });

  it("change status sends the guest's id", async () => {
    renderView();
    await action("تغيير الحالة");
    const dialog = await waitFor(() => dialogTitled(`تغيير حالة — ${GUEST.name}`));
    fireEvent.click(within(dialog).getByRole("button", { name: "تأكيد الحضور" }));
    await waitFor(() => expect(calls.some((c) => c.url === "/admin/change_status_event_users")).toBe(true));
    expect(calls.find((c) => c.url === "/admin/change_status_event_users")).toMatchObject({
      method: "put",
      body: { event_user_id: 77, status: "attend" },
    });
    // the host's list and report refresh
    await waitFor(() => expect(calls.filter((c) => c.url === "/admin/event_host/users").length).toBeGreaterThan(1));
  });

  it("attendance confirmation, details and wedding use the chosen sending number", async () => {
    renderView();
    await action("رسالة تأكيد");
    expect(toast.error).toHaveBeenCalledWith("من فضلك اختر رقم الإرسال أولاً");

    await pickPhone();
    await action("رسالة تأكيد");
    await confirmIn("تأكيد إرسال رسالة التأكيد");
    await waitFor(() => expect(calls.find((c) => c.url === "/admin/extra-templates/attendance_confirmation_message")?.body).toEqual({ event_users: [77], new_setting_id: 11 }));

    await action("تفاصيل");
    await confirmIn("تفاصيل المستخدم");
    await waitFor(() => expect(calls.find((c) => c.url === "/admin/event_user/sendEventDetailsMsg")?.body).toEqual({ phone_setting_id: "11", user_event_id: [77] }));

    await action("زفاف");
    await confirmIn("إرسال رسالة زفاف");
    await waitFor(() => expect(calls.find((c) => c.url === "/admin/event_user/sendWedingMsg")?.body).toEqual({ user_event_id: [77], phone_setting_id: 11 }));
  });

  it("flow, new congratulation and QR check", async () => {
    renderView();
    await action("إرسال فلو");
    const flow = await waitFor(() => dialogTitled("تأكيد إرسال Flow"));
    expect((within(flow).getByRole("spinbutton") as HTMLInputElement).value).toBe("3");
    fireEvent.click(within(flow).getByRole("button", { name: "تأكيد" }));
    await waitFor(() => expect(calls.find((c) => c.url === "/admin/extra-templates/send_flow")?.params).toEqual({ event_user_id: 77, count: 3 }));

    await action("تهنئة جديدة");
    await confirmIn("تأكيد إرسال التهنئة");
    await waitFor(() => expect(calls.find((c) => c.url === "/admin/extra-templates/send_congratulation_ar_new")?.params).toEqual({ event_user_id: 77 }));

    await action("تحقق QR");
    await confirmIn("تأكيد التحقق");
    await waitFor(() => expect(calls.some((c) => c.url === "/admin/qr-is-send/77")).toBe(true));
  });

  it("link invitation and image reminder", async () => {
    renderView();
    await pickPhone();
    await action("دعوة لينك");
    fireEvent.click(within(await waitFor(() => dialogTitled("إرسال دعوة بالرابط"))).getByRole("button", { name: "صورة" }));
    await waitFor(() => expect(calls.find((c) => c.url === "/admin/send-link-invitation")?.body).toEqual({ event_user_id: [77], type: "image", phone_setting_id: 11 }));

    await action("التذكير بالصورة");
    const reminder = await waitFor(() => dialogTitled(`التذكير بالصورة — ${GUEST.name}`));
    fireEvent.change(within(reminder).getByLabelText(/التاريخ والوقت|موعد/), { target: { value: "2027-01-05T19:30" } });
    fireEvent.click(within(reminder).getByRole("button", { name: /إرسال|جدولة|تأكيد/ }));
    await waitFor(() => expect(calls.find((c) => c.url === "/admin/events/send-reminders")?.body).toEqual({ event_users: [77], reminder_at: "2027-01-05 19:30:00", template_name: "reminder" }));
  });

  it("scan employees only get QR and entry", async () => {
    role = "scan_employee";
    renderView();
    const menu = await openMenu();
    const group = within(menu).getByText("الإجراءات").parentElement as HTMLElement;
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual(["QR أساسي", "دخول"]);
    expect(within(menu).queryByText("إرسالات جديدة")).toBeNull();
  });
});
