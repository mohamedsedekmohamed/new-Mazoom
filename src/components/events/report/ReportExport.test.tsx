import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin", isHydrated: true, isAuthenticated: true }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }) }));
vi.mock("@/utils/excelExport", () => ({ exportToExcel: vi.fn(() => Promise.resolve()) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { exportToExcel } from "@/utils/excelExport";
import { LocaleProvider } from "@/context/LocaleContext";
import { EVENT_REPORT_KINDS, eventReportsService } from "@/services/eventReports.service";
import { EventReportUsersView } from "@/components/events/report/EventReportUsersView";

const LOG = JSON.stringify({ entry: [{ changes: [{ value: { statuses: [{ errors: [{ message: "Message undeliverable", error_data: { details: "رقم غير مسجل على واتساب" } }] }] } }] }] });
const FAILED = { id: 9, name: "نوره", mobile: "96550000009", users_count: 2, status: "failed", log: LOG };
let excelBody: unknown;
const gets: string[] = [];
const originalAdapter = api.defaults.adapter;

beforeEach(() => {
  gets.length = 0;
  excelBody = { data: [FAILED] };
  vi.mocked(exportToExcel).mockClear();
  vi.mocked(toast.error).mockClear();
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    const url = config.url ?? "";
    gets.push(url);
    if (url === "/admin/faild_users/2437") return ok({ data: { data: [FAILED], current_page: 1, last_page: 1, total: 1 } });
    if (url === "/admin/excel-failed-users/2437") return ok(excelBody);
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderFailed = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <EventReportUsersView eventId="2437" cfg={EVENT_REPORT_KINDS.faild_users!} label="فشل الإرسال" />
      </LocaleProvider>
    </QueryClientProvider>
  );

describe("فشل الإرسال — Excel", () => {
  it("downloads excel-failed-users with the failure status and reason of each guest", async () => {
    renderFailed();
    fireEvent.click(await screen.findByRole("button", { name: /تحميل Excel/ }));
    await waitFor(() => expect(exportToExcel).toHaveBeenCalledTimes(1));
    expect(gets).toContain("/admin/excel-failed-users/2437");
    const params = vi.mocked(exportToExcel).mock.calls[0]![0] as {
      data: unknown[];
      fileName: string;
      columns: Array<{ header: string; accessor: (u: typeof FAILED) => unknown }>;
    };
    expect(params.fileName).toBe("event_2437_failed_users");
    expect(params.data).toEqual([FAILED]);
    expect(Object.fromEntries(params.columns.map((c) => [c.header, c.accessor(FAILED)]))).toEqual({
      Name: "نوره",
      Mobile: "96550000009",
      users_count: 2,
      Status: "failed",
      Error: "رقم غير مسجل على واتساب",
    });
  });

  it("nothing to export: says so instead of saving an empty file", async () => {
    excelBody = { data: [] };
    renderFailed();
    fireEvent.click(await screen.findByRole("button", { name: /تحميل Excel/ }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("لا توجد بيانات لتصديرها"));
    expect(exportToExcel).not.toHaveBeenCalled();
  });

  it("reads the rows whether they come as data, a bare array or a paginator", async () => {
    for (const body of [{ data: [FAILED] }, [FAILED], { data: { data: [FAILED], current_page: 1 } }]) {
      excelBody = body;
      expect(await eventReportsService.getExport("excel-failed-users", "2437")).toEqual([FAILED]);
    }
    excelBody = { message: "x" };
    expect(await eventReportsService.getExport("excel-failed-users", "2437")).toEqual([]);
  });
});
