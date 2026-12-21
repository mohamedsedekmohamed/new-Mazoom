import type React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const listen = vi.fn();
const channel = vi.fn(() => ({ listen }));
const leave = vi.fn();
vi.mock("@/lib/echo", () => ({ getEcho: () => Promise.resolve({ channel, leave }) }));
const back = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { GuestChatView } from "@/components/guest/GuestChatView";
import { GuestMemoriesView } from "@/components/guest/GuestMemoriesView";

// Sample responses from the backend doc
const CHAT = {
  chat: [
    { id: 101, msg: "ألف مبروك!", image: "https://x.com/storage/custom_chat/photo.jpg", is_read: 0, user_sent: 0, date: "2026-12-19", time: "08:30:15 PM" },
    { id: 102, msg: "أهلاً بك في الحفل", image: null, is_read: 1, user_sent: 1, date: "2026-12-19", time: "08:35:00 PM" },
  ],
  event: { id: 10, title: "حفل زفاف", date: "2026-12-25", time: "08:00 PM", address: "الرياض", image: "https://x.com/e.jpg" },
  event_user: { id: 55, event_id: 10, name: "أحمد محمد", code: "a4k9x2" },
  event_user_id: 55,
};
const MEMORIES = {
  memories: [{ id: 10, image_url: "https://x.com/storage/events/memories/img1.jpg", date: "2026-12-19", time: "09:15:00 PM" }],
  event: { id: 10, title: "حفل زفاف", date: "2026-12-25", time: "08:00 PM", address: "الرياض" },
  event_user_id: 55,
};

const posts: { url: string; data: FormData }[] = [];
const originalAdapter = api.defaults.adapter;
function backend(getBody: unknown, postError?: { status: number; body: unknown }) {
  api.defaults.adapter = async (config) => {
    if (config.method === "post") {
      posts.push({ url: config.url!, data: config.data as FormData });
      if (postError) {
        return Promise.reject(Object.assign(new Error("x"), { isAxiosError: true, config, response: { status: postError.status, data: postError.body, headers: {}, config } }));
      }
      return { data: { success: "ok" }, status: 200, statusText: "OK", headers: {}, config };
    }
    return { data: getBody, status: 200, statusText: "OK", headers: {}, config };
  };
}
const renderWithQuery = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const keys = (fd: FormData) => Array.from(fd.entries()).map(([k, v]) => [k, v instanceof File ? `File(${v.name})` : v]);

beforeEach(() => {
  posts.length = 0;
  vi.clearAllMocks();
  // jsdom has no scrollIntoView (browsers do)
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

describe("/chat/[code]", () => {
  it("shows the event, the owner's message as the owner's, the guest's image and 12h times", async () => {
    backend(CHAT);
    renderWithQuery(<GuestChatView eventCode="a4k9x2" />);
    expect(await screen.findByText("حفل زفاف")).toBeTruthy();
    expect(screen.getByText("أهلاً، أحمد محمد")).toBeTruthy();
    expect(screen.getByText("الرياض")).toBeTruthy();
    // user_sent: 1 → labelled as the event owner; user_sent: 0 → the guest's own message (not labelled)
    const owner = screen.getByText("أهلاً بك في الحفل").closest("div")!;
    expect(owner.textContent).toContain("صاحب المناسبة");
    const guest = screen.getByText("ألف مبروك!").closest("div")!;
    expect(guest.textContent).not.toContain("صاحب المناسبة");
    expect((screen.getByAltText("صورة مرفقة") as HTMLImageElement).src).toBe("https://x.com/storage/custom_chat/photo.jpg");
    expect(screen.getByText("08:30 م")).toBeTruthy();
    expect(screen.getByText("(1/2)", { exact: false })).toBeTruthy();
  });

  it("listens for new messages on chat.{event_user_id} / chat_event and refetches", async () => {
    backend(CHAT);
    renderWithQuery(<GuestChatView eventCode="a4k9x2" />);
    await screen.findByText("حفل زفاف");
    await waitFor(() => expect(channel).toHaveBeenCalledWith("chat.55"));
    expect(listen).toHaveBeenCalledWith(".chat_event", expect.any(Function));
    const before = posts.length;
    backend({ ...CHAT, chat: [...CHAT.chat, { id: 103, msg: "رد جديد", user_sent: 1, date: "2026-12-19", time: "09:00:00 PM" }] });
    await act(async () => listen.mock.calls[0]![1]());
    expect(await screen.findByText("رد جديد")).toBeTruthy();
    expect(posts.length).toBe(before);
  });

  it("sends with event_user_id from the response (Enter key)", async () => {
    backend(CHAT);
    renderWithQuery(<GuestChatView eventCode="a4k9x2" />);
    const box = await screen.findByPlaceholderText("اكتب رسالتك...");
    fireEvent.change(box, { target: { value: "مبروك يا عريس" } });
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]!.url).toBe("/api/user/chat/event_user_send_event_msg");
    expect(keys(posts[0]!.data)).toEqual([["event_user_id", "55"], ["msg", "مبروك يا عريس"]]);
  });

  it("blocks attaching once the guest has sent 2 images, and translates the backend's limit error", async () => {
    const two = { ...CHAT, chat: [CHAT.chat[0], { ...CHAT.chat[0], id: 104 }] };
    backend(two, { status: 400, body: { errors: "you have limit images 2" } });
    const { container } = renderWithQuery(<GuestChatView eventCode="a4k9x2" />);
    await screen.findByText("حفل زفاف");
    expect((container.querySelector('input[type="file"]') as HTMLInputElement).disabled).toBe(true);
    const box = screen.getByPlaceholderText("اكتب رسالتك...");
    fireEvent.change(box, { target: { value: "x" } });
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("وصلت للحد الأقصى للصور في المحادثة (2)"));
  });
});

describe("/memories/[code]", () => {
  it("shows images from image_url and the event details", async () => {
    backend(MEMORIES);
    renderWithQuery(<GuestMemoriesView eventCode="a4k9x2" />);
    expect(await screen.findByText("حفل زفاف")).toBeTruthy();
    expect((screen.getByAltText("ذكرى من المناسبة") as HTMLImageElement).src).toBe("https://x.com/storage/events/memories/img1.jpg");
    expect(screen.getByText("الرياض")).toBeTruthy();
  });

  it("uploads several photos at once as images[] with event_user_id, and refuses videos", async () => {
    backend(MEMORIES);
    globalThis.URL.createObjectURL = vi.fn(() => `blob:${Math.random()}`);
    globalThis.URL.revokeObjectURL = vi.fn();
    const { container } = renderWithQuery(<GuestMemoriesView eventCode="a4k9x2" />);
    await screen.findByText("حفل زفاف");
    const gallery = container.querySelector("input[multiple]") as HTMLInputElement;
    const files = [
      new File(["a"], "a.jpg", { type: "image/jpeg" }),
      new File(["b"], "b.png", { type: "image/png" }),
      new File(["v"], "v.mp4", { type: "video/mp4" }),
    ];
    fireEvent.change(gallery, { target: { files } });
    expect(toast.error).toHaveBeenCalledWith("يمكن مشاركة الصور فقط");
    fireEvent.click(await screen.findByText("مشاركة 2 صور"));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]!.url).toBe("/api/user/memories/send_memories");
    expect(keys(posts[0]!.data)).toEqual([["images[]", "File(a.jpg)"], ["images[]", "File(b.png)"], ["event_user_id", "55"]]);
  });
});

describe("back buttons", () => {
  it("event chat and memories link back to the invitation by code", async () => {
    backend(CHAT);
    renderWithQuery(<GuestChatView eventCode="a4k9x2" />);
    expect((await screen.findByLabelText("رجوع للدعوة")).getAttribute("href")).toBe("/event-login/a4k9x2");
    cleanup();
    backend(MEMORIES);
    renderWithQuery(<GuestMemoriesView eventCode="a4k9x2" />);
    expect((await screen.findByText("رجوع للدعوة")).closest("a")!.getAttribute("href")).toBe("/event-login/a4k9x2");
  });

  it("private chat (opened with the guest id) goes back instead of linking to a wrong invitation", async () => {
    backend(CHAT);
    renderWithQuery(<GuestChatView eventCode="123" isCustom />);
    const btn = await screen.findByLabelText("رجوع");
    expect(btn.tagName).toBe("BUTTON");
    expect(document.querySelector('a[href^="/event-login-custom/"]')).toBeNull();
    fireEvent.click(btn);
    expect(back).toHaveBeenCalled();
  });

  it("private memories (opened with uu_id) go back; event memories opened from a QR have no back button", async () => {
    backend(MEMORIES);
    renderWithQuery(<GuestMemoriesView eventCode="550e8400-e29b-41d4-a716-446655440000" isCustom />);
    fireEvent.click(await screen.findByText("رجوع للدعوة"));
    expect(back).toHaveBeenCalled();
    cleanup();
    renderWithQuery(<GuestMemoriesView eventCode="550e8400-e29b-41d4-a716-446655440000" />);
    await screen.findByText("حفل زفاف");
    expect(screen.queryByText("رجوع للدعوة")).toBeNull();
  });
});
