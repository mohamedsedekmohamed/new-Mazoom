import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin", isHydrated: true, isAuthenticated: true }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { EVENT_REPORT_KINDS } from "@/services/eventReports.service";
import { EventReportUsersView } from "@/components/events/report/EventReportUsersView";

const GUESTS = [
  { id: 201, name: "المكرمة ريم ام متعب", mobile: "966532323293", users_count: 1, status: "delivered" },
  { id: 202, name: "سارة", mobile: "966500000001", users_count: 2, status: "read" },
];
const posts: { url: string; body: unknown }[] = [];
const originalAdapter = api.defaults.adapter;

beforeEach(() => {
  posts.length = 0;
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.success).mockClear();
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    const url = config.url ?? "";
    if (config.method === "post") {
      posts.push({ url, body: typeof config.data === "string" ? JSON.parse(config.data) : config.data });
      return ok({ message: "" });
    }
    if (url === "/admin/events/phones_lists") return ok({ data: [{ id: 7, country_name: "السعودية", phone_numer_id: "1234", phone_number: "966500000000" }] });
    if (url.startsWith("/admin/failed-event-details/")) return ok({ data: { data: GUESTS, current_page: 1, last_page: 1, total: 2, per_page: 15 } });
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderNotConfirmed = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <EventReportUsersView eventId="1486" cfg={EVENT_REPORT_KINDS["failed-event-details"]!} label="لم يتم التأكيد" />
      </LocaleProvider>
    </QueryClientProvider>
  );
const dialog = (title: string) => screen.getByRole("heading", { name: title }).closest<HTMLElement>('[role="dialog"]')!;
const selectBoth = async () => {
  fireEvent.click(await screen.findByRole("checkbox", { name: "Select row 201" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row 202" }));
};
const choosePhone = async () => {
  await screen.findAllByText(/966500000000/);
  const phone = screen.getAllByRole("combobox").find((s) => within(s).queryByText(/966500000000/))!;
  fireEvent.change(phone, { target: { value: "7" } });
};

describe("لم يتم التأكيد — send tab actions", () => {
  it("shows رسالة تأكيد and دعوة بالرابط next to the other send buttons", async () => {
    renderNotConfirmed();
    await selectBoth();
    const labels = screen.getAllByRole("button").map((b) => b.textContent?.trim());
    expect(labels).toEqual(expect.arrayContaining(["Meta", "التصميم القديم", "التصميم الجديد", "رسالة تأكيد", "دعوة بالرابط", "رسالة مخصصة", "تهنئة", "حذف"]));
  });

  it("رسالة تأكيد: needs a sending number, confirms, then sends every selected guest", async () => {
    renderNotConfirmed();
    await selectBoth();
    fireEvent.click(screen.getByRole("button", { name: "رسالة تأكيد" }));
    expect(toast.error).toHaveBeenCalledWith("من فضلك اختر رقم الإرسال");
    expect(posts).toHaveLength(0);

    await choosePhone();
    fireEvent.click(screen.getByRole("button", { name: "رسالة تأكيد" }));
    const d = await waitFor(() => dialog("تأكيد إرسال رسالة التأكيد"));
    expect(within(d).getByText("هل تريد إرسال دعوة تأكيد الحضور إلى 2 مدعو؟")).toBeTruthy();
    fireEvent.click(within(d).getByRole("button", { name: "تأكيد" }));
    await waitFor(() =>
      expect(posts).toEqual([{ url: "/admin/extra-templates/attendance_confirmation_message", body: { event_users: [201, 202], new_setting_id: 7 } }])
    );
    expect(toast.success).toHaveBeenCalledWith("تم إرسال رسالة التأكيد بنجاح");
  });

  it("دعوة بالرابط: needs a sending number, asks for the file type, then sends", async () => {
    renderNotConfirmed();
    await selectBoth();
    fireEvent.click(screen.getByRole("button", { name: "دعوة بالرابط" }));
    expect(toast.error).toHaveBeenCalledWith("من فضلك اختر رقم الإرسال");

    await choosePhone();
    fireEvent.click(screen.getByRole("button", { name: "دعوة بالرابط" }));
    const d = await waitFor(() => dialog("إرسال دعوة بالرابط"));
    fireEvent.click(within(d).getByRole("button", { name: /فيديو/ }));
    await waitFor(() =>
      expect(posts).toEqual([{ url: "/admin/send-link-invitation", body: { event_user_id: [201, 202], type: "video", phone_setting_id: 7 } }])
    );
  });

  it("other reports don't get them", () => {
    expect(EVENT_REPORT_KINDS["all-invited-users"]!.bulk).not.toContain("attendanceConfirm");
    expect(EVENT_REPORT_KINDS["all-invited-users"]!.bulk).not.toContain("linkInvitation");
  });
});
