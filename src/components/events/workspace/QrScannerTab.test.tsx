import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";

vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }),
}));
// the camera itself isn't under test here
vi.mock("@/components/events/workspace/CameraQrScanner", () => ({
  CameraQrScanner: () => <div>camera</div>,
}));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { QrScannerTab } from "@/components/events/workspace/QrScannerTab";
import { SCAN_WELCOME_MS } from "@/components/events/workspace/ScanWelcome";

const TITLE = "بكل الحب والود نتشرف بدعوتكم لحضور حفل زفاف خالد و عائشه.";
let scanData: Record<string, unknown>;
let scanReply: Record<string, unknown>;
const posts: { url: string; body: Record<string, unknown> }[] = [];
const originalAdapter = api.defaults.adapter;

beforeEach(() => {
  posts.length = 0;
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.success).mockClear();
  scanData = { event_id: 522, user_name: "أحمد علي السالم", user_mobile: "96598840907", available: 3 };
  scanReply = { success: "تم عمل QR Scan بنجاح", available: 1, user: { id: 9, name: "أحمد علي السالم", mobile: "96598840907", suit_num: "14" } };
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const body = typeof config.data === "string" ? JSON.parse(config.data) : {};
    posts.push({ url: config.url!, body });
    const data = config.url === "/admin/scan_data" ? scanData : scanReply;
    return { data, status: 200, statusText: "", headers: {}, config };
  };
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  api.defaults.adapter = originalAdapter;
});

const renderScanner = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <QrScannerTab eventId="522" eventTitle={TITLE} />
    </QueryClientProvider>
  );

/** Enters a code, then confirms 2 guests */
async function admitTwo() {
  renderScanner();
  fireEvent.change(screen.getByPlaceholderText("امسح الكود أو أدخل الرقم..."), { target: { value: "https://mazoom.online/q/7731" } });
  fireEvent.click(screen.getByRole("button", { name: /جلب بيانات الدعوة/ }));
  await screen.findByRole("button", { name: /تأكيد دخول الضيف/ });
  fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2" } });
  fireEvent.click(screen.getByRole("button", { name: /تأكيد دخول الضيف/ }));
  return screen.findByRole("status");
}

describe("QrScannerTab welcome", () => {
  it("welcomes the guest by name with the entry details once the entry is confirmed", async () => {
    const welcome = await admitTwo();
    expect(posts.map((p) => p.url)).toEqual(["/admin/scan_data", "/admin/scan_qr"]);
    expect(posts[1]!.body).toEqual({ qr_id: "7731", users_count: 2 });

    expect(welcome.textContent).toContain("أهلاً وسهلاً");
    expect(screen.getByRole("heading", { name: "أحمد علي السالم" })).toBeTruthy();
    expect(welcome.textContent).toContain("سعداء بحضوركم");
    expect(welcome.textContent).toContain(TITLE);
    expect(welcome.textContent).toContain("تم دخول2 شخصين");
    expect(welcome.textContent).toContain("المتبقي في الدعوة1");
    expect(welcome.textContent).toContain("رقم الكرسي14");
    expect(welcome.textContent).toContain("وقت الدخول");
    // the big welcome replaces the old success toast, and the scanner is out of the way meanwhile
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.queryByText("camera")).toBeNull();
  });

  it("«مسح الضيف التالي» brings the scanner back and keeps a line about the last guest", async () => {
    await admitTwo();
    fireEvent.click(screen.getByRole("button", { name: /مسح الضيف التالي/ }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("camera")).toBeTruthy();
    expect(screen.getByText(/آخر دخول:/).textContent).toContain("أحمد علي السالم (2)");
  });

  it("returns to the scanner by itself after a few seconds", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await admitTwo();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SCAN_WELCOME_MS + 50);
    });
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("camera")).toBeTruthy();
  });

  it("no seat assigned (0) and no remaining count: those details are left out", async () => {
    scanReply = { success: "ok", user: { id: 9, name: "أحمد", mobile: "1", suit_num: 0 } };
    scanData = { event_id: 522, name: "سارة محمد" };
    const welcome = await admitTwo();
    expect(screen.getByRole("heading", { name: "سارة محمد" })).toBeTruthy();
    expect(welcome.textContent).not.toContain("رقم الكرسي");
    expect(welcome.textContent).not.toContain("المتبقي");
  });

  it("the next guest's scan (barcode reader) replaces the welcome", async () => {
    await admitTwo();
    scanData = { event_id: 522, user_name: "خالد العتيبي", available: 1 };
    for (const key of ["8", "8", "2", "Enter"]) fireEvent.keyDown(window, { key });
    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
    expect(await screen.findByText("خالد العتيبي")).toBeTruthy();
    expect(posts.at(-1)).toEqual({ url: "/admin/scan_data", body: { qr_id: "882" } });
  });

  it("a code from another event never reaches the welcome", async () => {
    scanData = { event_id: 999, user_name: "ضيف آخر" };
    renderScanner();
    fireEvent.change(screen.getByPlaceholderText("امسح الكود أو أدخل الرقم..."), { target: { value: "55" } });
    fireEvent.click(screen.getByRole("button", { name: /جلب بيانات الدعوة/ }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("هذا الكود لا يخص هذه الفعالية!"));
    expect(screen.queryByRole("status")).toBeNull();
    expect(posts.some((p) => p.url === "/admin/scan_qr")).toBe(false);
  });
});
