import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin", isHydrated: true, isAuthenticated: true }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { EVENT_REPORT_KINDS } from "@/services/eventReports.service";
import { SendBroadcastTab } from "@/components/events/workspace/SendBroadcastTab";
import { EventReportUsersView } from "@/components/events/report/EventReportUsersView";
import { toApiDateTime } from "@/components/events/reminders/ReminderForms";

const EVENT_FILE = "https://mazoom.online/images/events/card.png";
const GUEST = { id: 101, name: "نوف العنزان", mobile: "966597560634", users_count: 2, status: "hold", phone_number: "966500000000" };

const posts: { url: string; body: unknown }[] = [];
const gets: string[] = [];
/** What the report endpoint returns as Item (some report endpoints don't send it) */
let reportItem: { file?: string } | undefined = { file: EVENT_FILE };
const formEntries = (body: unknown) => (body instanceof FormData ? Object.fromEntries([...body.entries()].map(([k, v]) => [k, String(v)])) : body);
const originalAdapter = api.defaults.adapter;
function backend() {
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    const url = config.url ?? "";
    if (config.method === "post") {
      posts.push({ url, body: typeof config.data === "string" ? JSON.parse(config.data) : formEntries(config.data) });
      return ok({ message: "" });
    }
    gets.push(url);
    if (url === "/admin/events/phones_lists") return ok({ data: [{ id: 7, country_name: "السعودية", phone_numer_id: "1234", phone_number: "966500000000" }] });
    if (url === "/admin/phone_setting/lists") return ok({ items: [] });
    if (url === "/admin/events/event_lists") return ok({ employee: [], scan_employee: [] });
    if (url.endsWith("/send-events")) return ok({ Item: { file: EVENT_FILE, title: "حفل" }, event_users: { data: [GUEST], current_page: 1, last_page: 1, total: 1, per_page: 15 } });
    if (url.startsWith("/admin/not_remeber_users/")) return ok({ Item: reportItem, not_remember_users: { data: [GUEST], current_page: 1, last_page: 1, total: 1, per_page: 15 } });
    if (url.startsWith("/admin/is_remember/")) return ok({ Item: reportItem, data: { data: [GUEST], current_page: 1, last_page: 1, total: 1, per_page: 15 } });
    return ok({});
  };
}
const wrap = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>{ui}</LocaleProvider>
    </QueryClientProvider>
  );
/** The open window with this title (a closed Modal stays in the DOM ~250ms while it fades out) */
const dialog = (title: string | RegExp) => screen.getByRole("heading", { name: title }).closest<HTMLElement>('[role="dialog"]')!;
const choosePhone = async () => {
  await screen.findAllByText(/966500000000/);
  const phone = screen.getAllByRole("combobox").find((s) => within(s).queryByText(/966500000000/))!;
  fireEvent.change(phone, { target: { value: "7" } });
};
const selectGuest = async () => fireEvent.click(await screen.findByRole("checkbox", { name: "Select row 101" }));
const fillDateReminder = (d: HTMLElement) => {
  fireEvent.change(within(d).getByLabelText("نص الرسالة"), { target: { value: "نذكركم بموعد الحفل" } });
  fireEvent.change(within(d).getByLabelText("التاريخ"), { target: { value: "2026-12-30" } });
  fireEvent.change(within(d).getByLabelText("الوقت"), { target: { value: "20:00" } });
};
/** Pick old/new design, try sending empty (must be refused), fill the form and send */
const sendDateReminder = async (mode: "إرسال قديم" | "إرسال جديد", formTitle: string) => {
  fireEvent.click(within(dialog("اختر نوع الإرسال")).getByRole("button", { name: mode }));
  const form = dialog(formTitle);
  fireEvent.click(within(form).getByRole("button", { name: "إرسال (1)" }));
  expect(toast.error).toHaveBeenCalledWith("اكتب نص التذكير واختر التاريخ والوقت");
  expect(posts).toHaveLength(0);
  fillDateReminder(form);
  fireEvent.click(within(form).getByRole("button", { name: "إرسال (1)" }));
};
const scheduleImageReminder = (value: string) => {
  const form = dialog("التذكير بالصورة");
  fireEvent.change(within(form).getByLabelText("موعد التذكير"), { target: { value } });
  fireEvent.click(within(form).getByRole("button", { name: "تأكيد" }));
};
const REMEMBER_BODY = {
  sending_type2: "new_send",
  message2: "نذكركم بموعد الحفل",
  event_id: "522",
  date: "2026-12-30",
  time: "20:00",
  phone_setting_id: "7",
  file2: EVENT_FILE,
  "users[0][id]": "101",
};

beforeEach(() => {
  posts.length = 0;
  gets.length = 0;
  reportItem = { file: EVENT_FILE };
  localStorage.clear();
  vi.mocked(toast.error).mockClear();
  backend();
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

describe("reminder helpers", () => {
  it("turns a datetime-local value into the API's date-time", () => {
    expect(toApiDateTime("2026-12-30T18:00")).toBe("2026-12-30 18:00:00");
    expect(toApiDateTime("2026-12-30T18:00:15")).toBe("2026-12-30 18:00:15");
  });
});

describe("إرسال الدعوات: both reminders", () => {
  it("sends the date reminder (تذكير) to the selected guests through remember-users-to-event", async () => {
    wrap(<SendBroadcastTab eventId="522" />);
    await selectGuest();
    await choosePhone();
    fireEvent.click(screen.getByRole("button", { name: "تذكير" }));
    await sendDateReminder("إرسال جديد", "تذكير");
    await waitFor(() => expect(posts).toEqual([{ url: "/admin/remember-users-to-event", body: REMEMBER_BODY }]));
  });

  it("asks for the sending number before the date reminder", async () => {
    wrap(<SendBroadcastTab eventId="522" />);
    await selectGuest();
    fireEvent.click(screen.getByRole("button", { name: "تذكير" }));
    expect(toast.error).toHaveBeenCalledWith("من فضلك اختر رقم الإرسال أولاً");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("schedules the image reminder (التذكير بالصورة) for the selected guests through send-reminders", async () => {
    wrap(<SendBroadcastTab eventId="522" />);
    await selectGuest();
    fireEvent.click(screen.getByRole("button", { name: "التذكير بالصورة" }));
    scheduleImageReminder("2026-12-30T18:00");
    await waitFor(() =>
      expect(posts).toEqual([{ url: "/admin/events/send-reminders", body: { event_users: [101], reminder_at: "2026-12-30 18:00:00", template_name: "reminder" } }])
    );
  });

  it("offers both reminders in a guest's row menu", async () => {
    wrap(<SendBroadcastTab eventId="522" />);
    await choosePhone();
    fireEvent.click((await screen.findAllByTitle("التحكم"))[0]!);
    const menu = dialog("التحكم — نوف العنزان");
    expect(within(menu).getByRole("button", { name: /التذكير بالصورة/ })).toBeTruthy();
    fireEvent.click(within(menu).getByRole("button", { name: /^تذكير$/ }));
    await sendDateReminder("إرسال قديم", "تذكير — نوف العنزان");
    await waitFor(() => expect(posts).toEqual([{ url: "/admin/remember-users-to-event", body: { ...REMEMBER_BODY, sending_type2: "old_send" } }]));
  });
});

describe("report page (عدم التذكير): both reminders", () => {
  const renderReport = () => wrap(<EventReportUsersView eventId="522" cfg={EVENT_REPORT_KINDS.not_remeber_users!} label="عدم التذكير" />);

  it("shows the sending number (phone_number) as رقم الإرسال, on both remember reports", async () => {
    backend();
    for (const kind of ["not_remeber_users", "is_remember"] as const) {
      const { unmount } = wrap(<EventReportUsersView eventId="522" cfg={EVENT_REPORT_KINDS[kind]!} label={kind} />);
      const header = await screen.findByRole("columnheader", { name: "رقم الإرسال" });
      const row = (await screen.findByText("نوف العنزان")).closest("tr")!;
      const col = [...header.parentElement!.children].indexOf(header);
      expect(row.children[col]?.textContent).toContain("966500000000");
      unmount();
    }
  });

  it("has the same two reminders as the send tab: تذكير and التذكير بالصورة", async () => {
    renderReport();
    await selectGuest();
    expect(screen.getByRole("button", { name: "تذكير" })).toBeTruthy();
    // the old third button (set_remeber_at) is gone
    expect(screen.queryByRole("button", { name: "موعد التذكير" })).toBeNull();
    expect(screen.getAllByRole("button", { name: /تذكير|التذكير/ }).map((b) => b.textContent?.trim())).toEqual(["تذكير", "التذكير بالصورة"]);
    fireEvent.click(screen.getByRole("button", { name: "التذكير بالصورة" }));
    scheduleImageReminder("2026-12-31T09:30");
    await waitFor(() =>
      expect(posts).toEqual([{ url: "/admin/events/send-reminders", body: { event_users: [101], reminder_at: "2026-12-31 09:30:00", template_name: "reminder" } }])
    );
  });

  it("still sends تذكير through remember-users-to-event, now with the required-fields check", async () => {
    renderReport();
    await selectGuest();
    await choosePhone();
    fireEvent.click(screen.getByRole("button", { name: "تذكير" }));
    await sendDateReminder("إرسال جديد", "رسالة تذكير");
    await waitFor(() => expect(posts).toEqual([{ url: "/admin/remember-users-to-event", body: REMEMBER_BODY }]));
  });

  it("no Item.file in the report: still attaches the event's file, taken from send-events like the send tab", async () => {
    reportItem = undefined;
    renderReport();
    await selectGuest();
    await choosePhone();
    fireEvent.click(screen.getByRole("button", { name: "تذكير" }));
    await sendDateReminder("إرسال جديد", "رسالة تذكير");
    await waitFor(() => expect(posts).toEqual([{ url: "/admin/remember-users-to-event", body: REMEMBER_BODY }]));
    expect(REMEMBER_BODY.file2).toBe(EVENT_FILE);
    expect(gets.some((u) => u === "/admin/events/522/send-events")).toBe(true);
  });

  it("uses the report's own Item.file when it has one (no extra request)", async () => {
    renderReport();
    await selectGuest();
    await choosePhone();
    fireEvent.click(screen.getByRole("button", { name: "تذكير" }));
    await sendDateReminder("إرسال جديد", "رسالة تذكير");
    await waitFor(() => expect(posts).toEqual([{ url: "/admin/remember-users-to-event", body: REMEMBER_BODY }]));
    expect(gets.some((u) => u.endsWith("/send-events"))).toBe(false);
  });

  it("puts التذكير بالصورة wherever تذكير is", () => {
    const kinds = Object.entries(EVENT_REPORT_KINDS).filter(([, c]) => c.bulk.includes("remember"));
    expect(kinds.length).toBe(4);
    for (const [, c] of kinds) expect(c.bulk).toContain("imageReminder");
  });
});
