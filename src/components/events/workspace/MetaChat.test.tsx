import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { WhatsappMetaTab } from "@/components/events/workspace/WhatsappMetaTab";
import { dayLabel, resolveTicks } from "@/components/events/workspace/MetaChatThread";

// The backend's own example (watts_chat_meta doc)
const TEMPLATE_MSG = {
  id: 101,
  phone: "96595557649",
  name: "أحمد محمد",
  direction: "outgoing",
  is_sent_by_me: true,
  message_type: "template",
  message: "مرحباً أحمد، نتشرف بدعوتكم لحضور حفل الزفاف يوم الجمعة.",
  raw_message: "wedding_invite_ar",
  template_name: "wedding_invite_ar",
  template_details: {
    name: "wedding_invite_ar",
    language: "ar",
    category: "UTILITY",
    approval_status: "APPROVED",
    header: { type: "image", text: null },
    body: "مرحباً {{1}}، نتشرف بدعوتكم لحضور حفل الزفاف يوم الجمعة.",
    rendered_body: "مرحباً أحمد، نتشرف بدعوتكم لحضور حفل الزفاف يوم الجمعة.",
    footer: "فريق معزوم",
    buttons: [
      { type: "quick_reply", text: "تأكيد الحضور", url: null, phone_number: null },
      { type: "quick_reply", text: "اعتذار", url: null, phone_number: null },
    ],
    parameters: ["أحمد"],
    source: "meta_api",
  },
  status: "read",
  status_ar: "تمت القراءة",
  ticks: "double_blue",
  is_sent: true,
  is_delivered: true,
  is_read: true,
  is_failed: false,
  sent_at: "2026-12-26 20:10:00",
  delivered_at: "2026-12-26 20:10:03",
  read_at: "2026-12-26 20:11:15",
  failed_at: null,
  time_formatted: "08:10 PM",
  date_key: "2026-12-26",
  created_at: "2026-12-26 20:10:00",
};
const INCOMING = {
  id: 102,
  direction: "incoming",
  is_sent_by_me: false,
  message_type: "button",
  message: "تأكيد الحضور",
  template_name: null,
  template_details: null,
  status: "received",
  status_ar: "رسالة واردة",
  ticks: "none",
  time_formatted: "08:12 PM",
  date_key: "2026-12-26",
  created_at: "2026-12-26 20:12:00",
};
const FAILED = {
  id: 103,
  direction: "outgoing",
  is_sent_by_me: true,
  message_type: "text",
  message: "شكراً لتأكيد حضورك!",
  template_name: null,
  template_details: null,
  status: "failed",
  status_ar: "فشل الإرسال",
  ticks: "error",
  is_failed: true,
  sent_at: "2026-12-26 20:13:00",
  failed_at: "2026-12-26 20:13:02",
  time_formatted: "08:13 PM",
  date_key: "2026-12-26",
  error_code: "131047",
  error_message: "Re-engagement message - More than 24 hours have passed since the customer last replied to this number.",
  created_at: "2026-12-26 20:13:00",
};
const OLDER = { ...INCOMING, id: 90, message_type: "text", message: "السلام عليكم", date_key: "2026-12-25", time_formatted: "11:05 AM" };

let chatBody: Record<string, unknown>;
let calls: Array<{ method: string; url: string; params?: Record<string, unknown>; body?: unknown }> = [];
const originalAdapter = api.defaults.adapter;

beforeEach(() => {
  // jsdom has no scrolling; the tab scrolls to the newest message
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 26, 21, 0));
  calls = [];
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.success).mockClear();
  chatBody = {
    status: "success",
    templates_synced: true,
    templates_source: "meta_api",
    display_phone_number: "96590000000",
    summary: { total: 4, incoming: 2, outgoing: 2, templates: 1, sent: 0, delivered: 0, read: 1, failed: 1, pending: 0 },
    data: [OLDER, TEMPLATE_MSG, INCOMING, FAILED],
  };
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const body = typeof config.data === "string" ? JSON.parse(config.data) : config.data;
    calls.push({ method: config.method!, url: config.url!, params: config.params, body });
    const ok = (data: unknown) => ({ data, status: 200, statusText: "", headers: {}, config });
    if (config.url === "/admin/events/phones_lists") return ok({ data: [{ id: 7, country_name: "الكويت", phone_numer_id: "123", phone_number: "96590000000" }] });
    if (config.url?.endsWith("/event-visitors")) return ok({ event_users: { data: [{ id: 442, name: "أحمد محمد", mobile: "96595557649" }], current_page: 1, last_page: 1, total: 1 } });
    if (config.url === "/admin/watts_chat_meta") return ok(chatBody);
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  api.defaults.adapter = originalAdapter;
});

async function openChat() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <WhatsappMetaTab eventId="15" />
      </LocaleProvider>
    </QueryClientProvider>
  );
  const option = await screen.findByRole("option", { name: /الكويت/ });
  fireEvent.change(option.closest("select")!, { target: { value: "7" } });
  await screen.findByText("فريق معزوم");
}
const bubbleOf = (text: string) => screen.getByText(text).closest(".rounded-xl") as HTMLElement;

describe("واتساب ميتا — chat per the watts_chat_meta doc", () => {
  it("asks for the conversation with the customer's phone and the sending number", async () => {
    await openChat();
    expect(calls.find((c) => c.url === "/admin/watts_chat_meta")?.params).toEqual({ phone: "96595557649", phone_numer_id: "7" });
  });

  it("shows the template as the guest saw it: name, category, media header, filled-in text, footer, buttons", async () => {
    await openChat();
    const card = bubbleOf("فريق معزوم");
    expect(within(card).getByText(/قالب: wedding_invite_ar/)).toBeTruthy();
    expect(within(card).getByText("خدمية")).toBeTruthy();
    expect(within(card).getByText("عربي")).toBeTruthy();
    expect(within(card).getByText("صورة")).toBeTruthy();
    expect(within(card).getByText("مرحباً أحمد، نتشرف بدعوتكم لحضور حفل الزفاف يوم الجمعة.")).toBeTruthy();
    expect(within(card).getByText("تأكيد الحضور")).toBeTruthy();
    expect(within(card).getByText("اعتذار")).toBeTruthy();
    // the placeholder version is not shown
    expect(screen.queryByText(/\{\{1\}\}/)).toBeNull();
  });

  it("ticks come from `ticks`, with the status times on hover/tap; time from time_formatted", async () => {
    await openChat();
    const card = bubbleOf("فريق معزوم");
    const tick = within(card).getByRole("button", { name: "تمت القراءة" });
    expect(tick.querySelector("svg")?.getAttribute("class")).toContain("text-[#53bdeb]");
    const tip = within(card).getByRole("tooltip");
    expect(tip.textContent).toContain("أُرسلت");
    expect(tip.textContent).toContain("وصلت");
    expect(tip.textContent).toContain("قُرئت");
    expect(within(card).getByText("08:10 م")).toBeTruthy();
  });

  it("incoming button replies have no ticks; failed messages show a red reason strip", async () => {
    await openChat();
    const reply = bubbleOf("ضغط على زر");
    expect(within(reply).queryByRole("button")).toBeNull();

    const failed = bubbleOf("شكراً لتأكيد حضورك!");
    expect(within(failed).getByRole("button", { name: "فشل الإرسال" })).toBeTruthy();
    expect(failed.textContent).toContain("#131047");
    expect(failed.textContent).toContain("More than 24 hours have passed");
  });

  it("groups by day with «أمس» / «اليوم» dividers", async () => {
    await openChat();
    const days = screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"));
    expect(days).toEqual(["أمس", "اليوم"]);
    expect(within(screen.getByRole("region", { name: "أمس" })).getByText("السلام عليكم")).toBeTruthy();
  });

  it("summary bar with counts and the sending number; warns when templates aren't synced", async () => {
    chatBody = { ...chatBody, templates_synced: false, templates_source: "missing_waba_id" };
    await openChat();
    expect(screen.getByText(/الرسائل/).textContent).toBe("الرسائل 4");
    expect(screen.getByText(/مقروءة/).textContent).toBe("مقروءة 1");
    expect(screen.getByText(/فاشلة/).textContent).toBe("فاشلة 1");
    expect(screen.getByText(/^قوالب/).textContent).toBe("قوالب 1");
    expect(screen.getByText("96590000000")).toBeTruthy();
    expect(screen.getByText("القوالب غير مزامنة مع ميتا").closest("span")?.getAttribute("title")).toBe("missing_waba_id");
  });

  it("«تحديث القوالب» re-fetches with refresh_templates=1 and shows the new data", async () => {
    chatBody = { ...chatBody, templates_synced: false };
    await openChat();
    chatBody = { ...chatBody, templates_synced: true };
    fireEvent.click(screen.getByRole("button", { name: /تحديث القوالب/ }));
    await waitFor(() => expect(calls.some((c) => c.url === "/admin/watts_chat_meta" && c.params?.refresh_templates === 1)).toBe(true));
    await waitFor(() => expect(screen.queryByText("القوالب غير مزامنة مع ميتا")).toBeNull());
    expect(toast.success).toHaveBeenCalledWith("تم تحديث القوالب من ميتا");
  });

  it("replies are still sent the current way (with the sending number)", async () => {
    await openChat();
    fireEvent.change(screen.getByPlaceholderText("اكتب رسالة..."), { target: { value: "أهلاً بك" } });
    fireEvent.click(screen.getByTitle("إرسال"));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "post")).toMatchObject({
        url: "/admin/send_message",
        body: { phone: "96595557649", phone_numer_id: "7", message: "أهلاً بك" },
      })
    );
  });
});

describe("helpers", () => {
  it("works out ticks from the status when a message has none", () => {
    expect(resolveTicks({ id: 1, is_sent_by_me: 1, status: "delivered" })).toBe("double_gray");
    expect(resolveTicks({ id: 1, is_sent_by_me: 1, status: "pending" })).toBe("clock");
    expect(resolveTicks({ id: 1, is_sent_by_me: 0, status: "received" })).toBe("none");
  });
  it("labels older days with the date", () => {
    expect(dayLabel("2026-12-20", new Date(2026, 11, 26))).toBe("الأحد، 20 ديسمبر 2026");
  });
});
