import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { normalizeWaPhone, waWebService } from "@/services/waWeb.service";
import { WaLinkPanel, formatPairingCode } from "@/components/waweb/WaLinkPanel";

const posts: { url: string; body: unknown }[] = [];
const originalAdapter = api.defaults.adapter;
beforeEach(() => {
  posts.length = 0;
  vi.mocked(toast.error).mockClear();
  api.defaults.adapter = async (config) => {
    posts.push({ url: config.url!, body: config.data ? JSON.parse(config.data as string) : undefined });
    const data = config.url!.endsWith("/pairing-code") || config.url!.endsWith("/start")
      ? { status: true, data: { session_key: "main", state: "qr_ready", pairing_code: "YR1BTD21" } }
      : {};
    return { data, status: 200, statusText: "OK", headers: {}, config };
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderPanel = (props: Partial<Parameters<typeof WaLinkPanel>[0]> = {}) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WaLinkPanel sessionKey="main" qr={null} {...props} />
    </QueryClientProvider>
  );

describe("WhatsApp pairing code", () => {
  it("normalizes the number: digits with the country code, no + / spaces / 00", () => {
    expect(normalizeWaPhone("+20 103 443 3148")).toBe("201034433148");
    expect(normalizeWaPhone("00201034433148")).toBe("201034433148");
    expect(normalizeWaPhone("1234567")).toBeNull();
    expect(formatPairingCode("YR1BTD21")).toBe("YR1B-TD21");
  });

  it("starts with a phone and requests a code on the documented addresses", async () => {
    const started = await waWebService.startSession("main", "201034433148");
    await waWebService.startSession("other");
    const code = await waWebService.requestPairingCode("main", "201034433148");
    expect(started.data?.pairing_code).toBe("YR1BTD21");
    expect(code).toBe("YR1BTD21");
    expect(posts).toEqual([
      { url: "/admin/wa_web/sessions/start", body: { session_key: "main", phone: "201034433148" } },
      { url: "/admin/wa_web/sessions/start", body: { session_key: "other" } },
      { url: "/admin/wa_web/sessions/main/pairing-code", body: { phone: "201034433148" } },
    ]);
  });

  it("deletes a session with DELETE sessions/{key}", async () => {
    let seen = "";
    api.defaults.adapter = async (config) => {
      seen = `${config.method!.toUpperCase()} ${config.url}`;
      return { data: { status: true }, status: 200, statusText: "OK", headers: {}, config };
    };
    await waWebService.deleteSession("old_session");
    expect(seen).toBe("DELETE /admin/wa_web/sessions/old_session");
  });

  it("asks for a code by phone and shows it with the steps", async () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "الربط برقم الهاتف" }));
    const input = screen.getByLabelText("رقم الواتساب بكود الدولة");

    fireEvent.change(input, { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: "طلب كود الربط" }));
    expect(toast.error).toHaveBeenCalled();
    expect(posts).toEqual([]);

    fireEvent.change(input, { target: { value: "+20 1034433148" } });
    fireEvent.click(screen.getByRole("button", { name: "طلب كود الربط" }));
    expect((await screen.findByTestId("pairing-code")).textContent).toBe("YR1B-TD21");
    expect(posts).toEqual([{ url: "/admin/wa_web/sessions/main/pairing-code", body: { phone: "201034433148" } }]);
    expect(screen.getByText("اختر الربط باستخدام رقم الهاتف بدلاً من ذلك")).toBeTruthy();
    expect(screen.getByRole("button", { name: "كود جديد" })).toBeTruthy();
  });

  it("opens on the code from starting the session, and follows the status polling's code", async () => {
    const { rerender } = renderPanel({ initialPhone: "201034433148", initialCode: "AAAABBBB" });
    expect(screen.getByRole("button", { name: "الربط برقم الهاتف" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("pairing-code").textContent).toBe("AAAA-BBBB");
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <WaLinkPanel sessionKey="main" qr={null} statusCode="CCCCDDDD" initialPhone="201034433148" initialCode="AAAABBBB" />
      </QueryClientProvider>
    );
    await waitFor(() => expect(screen.getByTestId("pairing-code").textContent).toBe("CCCC-DDDD"));
  });

  it("shows the QR by default", () => {
    renderPanel({ qr: "data:image/png;base64,AAAA" });
    expect(screen.getByRole("button", { name: "مسح رمز QR" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByAltText("WhatsApp QR")).toBeTruthy();
  });
});
