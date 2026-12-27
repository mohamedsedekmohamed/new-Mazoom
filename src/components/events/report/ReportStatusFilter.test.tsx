import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin", isHydrated: true, isAuthenticated: true }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }) }));

import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { EVENT_REPORT_KINDS } from "@/services/eventReports.service";
import { EventReportUsersView } from "@/components/events/report/EventReportUsersView";

const GUEST = { id: 301, name: "نوره", mobile: "96550000001", users_count: 1, status: "hold" };
let gets: Array<{ url: string; params: Record<string, unknown>; uri: string }> = [];
const originalAdapter = api.defaults.adapter;

beforeEach(() => {
  gets = [];
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    const url = config.url ?? "";
    if (/^\/admin\/[^/]+\/2437$/.test(url)) {
      gets.push({ url, params: { ...(config.params as Record<string, unknown>) }, uri: api.getUri(config) });
      return ok({ data: { data: [GUEST], current_page: 1, last_page: 1, total: 1, per_page: 15 } });
    }
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderKind = (kind: string) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <EventReportUsersView eventId="2437" cfg={EVENT_REPORT_KINDS[kind]!} label={kind} />
      </LocaleProvider>
    </QueryClientProvider>
  );
const filterGroup = () => screen.queryByRole("group", { name: "تصفية حسب حالة الدعوة" });
const last = () => gets[gets.length - 1]!;

describe("report lists — status filter (?status / ?status[])", () => {
  it("sends nothing by default, one status as ?status=, several as ?status[]=, and «الكل» clears it", async () => {
    renderKind("all-invited-users");
    await waitFor(() => expect(gets).toHaveLength(1));
    expect(last().params).toEqual({ page: 1, search: "" });

    const group = filterGroup()!;
    expect(within(group).getAllByRole("button").map((b) => b.textContent)).toEqual([
      "الكل",
      "انتظار",
      "تم الإرسال",
      "تم التسليم",
      "تمت القراءة",
      "تأكيد الحضور",
      "اعتذار",
      "فشل",
    ]);

    fireEvent.click(within(group).getByRole("button", { name: "انتظار" }));
    await waitFor(() => expect(last().params).toEqual({ page: 1, search: "", status: "hold" }));
    expect(last().uri).toContain("status=hold");
    expect(within(group).getByRole("button", { name: "انتظار" }).getAttribute("aria-pressed")).toBe("true");
    expect(within(group).getByRole("button", { name: "الكل" }).getAttribute("aria-pressed")).toBe("false");

    // "فشل" covers failed-v2 too
    fireEvent.click(within(group).getByRole("button", { name: "فشل" }));
    await waitFor(() => expect(last().params.status).toEqual(["hold", "failed", "failed-v2"]));
    expect(decodeURIComponent(last().uri)).toContain("status[]=hold&status[]=failed&status[]=failed-v2");

    fireEvent.click(within(group).getByRole("button", { name: "الكل" }));
    await waitFor(() => expect(last().params).toEqual({ page: 1, search: "" }));
  });

  it("lists fixed to one status don't offer the filter", async () => {
    for (const kind of ["not-attend-event-details", "hold-event-details", "non-attendance-event-details", "faild_users"]) {
      renderKind(kind);
      await waitFor(() => expect(gets.some((g) => g.url === `/admin/${kind}/2437`)).toBe(true));
      expect(filterGroup()).toBeNull();
      cleanup();
    }
  });

  it("«لم يتم التأكيد» leaves out «اعتذار», which that list never contains", async () => {
    renderKind("failed-event-details");
    const group = await waitFor(() => filterGroup()!);
    expect(within(group).queryByRole("button", { name: "اعتذار" })).toBeNull();
    expect(within(group).getByRole("button", { name: "تم الإرسال" })).toBeTruthy();
  });

  it("every other report list gets the filter", () => {
    const withFilter = Object.entries(EVENT_REPORT_KINDS)
      .filter(([, cfg]) => cfg.statusFilter !== false)
      .map(([k]) => k)
      .sort();
    expect(withFilter).toEqual(
      [
        "all-invited-users",
        "event-qr-details",
        "confirmed-event-details",
        "failed-event-details",
        "qr-sent-event-details",
        "is_remember",
        "not_remeber_users",
        "confirmed-users-web-chat",
      ].sort()
    );
  });
});
