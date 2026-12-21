import type React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), useRouter: () => ({ back: vi.fn(), push: vi.fn(), replace: vi.fn() }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { GuestPortalView } from "@/components/guest/GuestPortalView";
import type { GuestPortalResponse } from "@/types";

const CODE = "a4k9x2";
const base = (over: Partial<NonNullable<GuestPortalResponse["event_user"]>> = {}, rest: Partial<GuestPortalResponse> = {}): GuestPortalResponse => ({
  event_user: {
    id: 55,
    code: CODE,
    name: "أحمد محمد",
    users_count: 3,
    accept_count: 0,
    status: "hold",
    suit_num: 12,
    event: { id: 10, title: "حفل زفاف", date: "2026-12-25", time: "08:00 PM", address: "الرياض" },
    ...over,
  },
  qr_row: { uu_id: "550e8400-e29b-41d4-a716-446655440000", qr_link: "https://mazoom.online/storage/qr/55.png" },
  ...rest,
});

const posts: { url: string; body: Record<string, unknown> }[] = [];
const gets: string[] = [];
const originalAdapter = api.defaults.adapter;
function backend(portal: GuestPortalResponse) {
  api.defaults.adapter = async (config) => {
    if (config.method === "post") {
      posts.push({ url: config.url!, body: JSON.parse(config.data as string) });
      return { data: { message: "ok" }, status: 200, statusText: "OK", headers: {}, config };
    }
    gets.push(config.url!);
    const data = config.url!.includes("voice_msgs") ? { event_voice: { data: [] } } : portal;
    return { data, status: 200, statusText: "OK", headers: {}, config };
  };
}
const renderPortal = () => {
  sessionStorage.setItem(`envelope_opened_${CODE}`, "1"); // skip the envelope animation
  return render(<QueryClientProvider client={new QueryClient()}>{(<GuestPortalView userCode={CODE} />) as React.ReactElement}</QueryClientProvider>);
};
const options = () => Array.from(document.querySelectorAll("#users_count option")).map((o) => o.textContent);

beforeEach(() => {
  posts.length = 0;
  gets.length = 0;
  vi.clearAllMocks();
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

describe("/event-login/[code] — like the old invitation page", () => {
  it("before accepting: status, seats, confirm button; no congratulation, voice, memories or chat yet", async () => {
    backend(base());
    renderPortal();
    expect(await screen.findByText("انتظار القبول")).toBeTruthy();
    expect(screen.getByText("العدد المسموح به").nextSibling!.textContent).toBe("3");
    expect(screen.getByText("المقاعد المؤكدة").nextSibling!.textContent).toBe("0");
    expect(options()).toEqual(["اختر عدد الأشخاص...", "1 شخص", "2 أشخاص", "3 أشخاص"]);
    expect(screen.getByText("تأكيد الحضور الآن")).toBeTruthy();
    expect(screen.getByText("اعتذار عن الحضور")).toBeTruthy();
    expect(screen.queryByText("ذكريات الحفل")).toBeNull();
    expect(screen.queryByText("محادثة الحفل")).toBeNull();
    expect(screen.queryByText("إرسال التهنئة")).toBeNull();
    expect(gets.some((u) => u.includes("voice_msgs"))).toBe(false);
  });

  it("reads the QR from qr_link and the table number from suit_num (the old page's fields)", async () => {
    backend(base());
    renderPortal();
    expect(((await screen.findByAltText("QR Pass")) as HTMLImageElement).src).toBe("https://mazoom.online/storage/qr/55.png");
    expect(screen.getByText("رقم الطاولة / المقعد: 12")).toBeTruthy();
  });

  it("confirming requires choosing a count, then sends accept_event with it", async () => {
    backend(base());
    renderPortal();
    fireEvent.click(await screen.findByText("تأكيد الحضور الآن"));
    expect(toast.error).toHaveBeenCalledWith("يرجى تحديد عدد الأشخاص");
    expect(posts).toHaveLength(0);
    fireEvent.change(document.getElementById("users_count")!, { target: { value: "2" } });
    fireEvent.click(screen.getByText("تأكيد الحضور الآن"));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toEqual({ url: "/new-save-event-user-action", body: { event_user_id: 55, code: CODE, action: "accept_event", users_count: "2", msg: "تم قبول الدعوة" } });
  });

  it("after accepting part of the seats: only the remaining seats, 'update' button, and everything unlocked", async () => {
    backend(base({ status: "attend", accept_count: 1 }, { accept_event: { id: 1 } }));
    renderPortal();
    expect(await screen.findByText("تم تأكيد الحضور")).toBeTruthy();
    expect(options()).toEqual(["اختر عدد الأشخاص...", "1 شخص", "2 أشخاص"]);
    expect(screen.getByText("تحديث عدد الحضور")).toBeTruthy();
    expect(screen.getByText("ذكريات الحفل").closest("a")!.getAttribute("href")).toBe(`/memories/${CODE}`);
    expect(screen.getByText("محادثة الحفل").closest("a")!.getAttribute("href")).toBe(`/chat/${CODE}`);
    expect(screen.getByText("إرسال التهنئة")).toBeTruthy();
    await waitFor(() => expect(gets).toContain("/api/user/chat/voice_msgs/55"));
  });

  it("all seats confirmed: no count picker", async () => {
    backend(base({ status: "attend", accept_count: 3 }, { accept_event: { id: 1 } }));
    renderPortal();
    expect(await screen.findByText("تم تأكيد جميع المقاعد المسموح بها (3)")).toBeTruthy();
    expect(document.getElementById("users_count")).toBeNull();
  });

  it("shows the congratulation sent and the host's reply, and does not offer a second one", async () => {
    backend(base({ status: "attend", accept_count: 2 }, { accept_event: { id: 1 }, yes_receive_congratulation: { message: "ألف مبروك", reply: [{ message: "الله يبارك فيك" }] } }));
    renderPortal();
    expect(await screen.findByText("«ألف مبروك»")).toBeTruthy();
    expect(screen.getByText("«الله يبارك فيك»")).toBeTruthy();
    expect(screen.queryByText("إرسال التهنئة")).toBeNull();
  });

  it("a congratulation keeps the confirmed count (never resets it)", async () => {
    backend(base({ status: "attend", accept_count: 2 }, { accept_event: { id: 1 } }));
    renderPortal();
    fireEvent.change(await screen.findByPlaceholderText("اكتب تهنئتك هنا..."), { target: { value: "مبروك" } });
    fireEvent.click(screen.getByText("إرسال التهنئة"));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]!.body).toMatchObject({ action: "yes_receive_congratulation", users_count: 2, msg: "مبروك" });
  });

  it("apologising: opens a box, sends refuse_event with 0 seats and the optional message", async () => {
    backend(base());
    renderPortal();
    fireEvent.click(await screen.findByText("اعتذار عن الحضور"));
    fireEvent.change(screen.getByPlaceholderText("اكتب رسالتك هنا... (اختياري)"), { target: { value: "مسافر" } });
    fireEvent.click(screen.getByText("تأكيد الاعتذار"));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]!.body).toMatchObject({ action: "refuse_event", users_count: 0, msg: "مسافر" });
  });

  it("after apologising: shows the apology and the host's reply, no second apology button", async () => {
    backend(base({ status: "not-attend" }, { apologize_messages: { message: "مسافر", reply: [{ message: "نعذرك" }] } }));
    renderPortal();
    expect(await screen.findByText("اعتذار")).toBeTruthy();
    expect(screen.getByText("«مسافر»")).toBeTruthy();
    expect(screen.getByText("«نعذرك»")).toBeTruthy();
    expect(screen.queryByText("اعتذار عن الحضور")).toBeNull();
  });
});
