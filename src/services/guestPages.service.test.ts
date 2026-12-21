import { afterEach, describe, expect, it } from "vitest";
import { api } from "@/lib/axios";
import {
  eventImageUrl,
  guestPagesService,
  isFromEventOwner,
  isQrUuid,
  memoryImageUrl,
  translateGuestApiError,
} from "@/services/guestPages.service";

type Call = { method: string; url: string; data: unknown; timeout?: number };
const calls: Call[] = [];
const originalAdapter = api.defaults.adapter;
function respondWith(body: unknown) {
  api.defaults.adapter = async (config) => {
    calls.push({ method: config.method!, url: config.url!, data: config.data, timeout: config.timeout });
    return { data: body, status: 200, statusText: "OK", headers: {}, config };
  };
}
const fields = (fd: unknown) => Array.from((fd as FormData).entries()).map(([k, v]) => [k, v instanceof File ? `File(${v.name})` : v]);

afterEach(() => {
  calls.length = 0;
  api.defaults.adapter = originalAdapter;
});

describe("endpoints from the Event Chat & Memories doc", () => {
  it("chat by code: GET /api/user/chat/event_code_msgs/{code}", async () => {
    respondWith({ chat: [], event_user_id: 55 });
    const data = await guestPagesService.getChat("a4k9x2", false);
    expect(calls[0]).toMatchObject({ method: "get", url: "/api/user/chat/event_code_msgs/a4k9x2" });
    expect(data.event_user_id).toBe(55);
  });

  it("send: POST event_user_send_event_msg with event_user_id, msg and image", async () => {
    respondWith({ success: "You send msg success" });
    await guestPagesService.sendChatMessage({ isCustom: false, userId: 55, msg: "ألف مبروك", image: new File(["x"], "p.jpg", { type: "image/jpeg" }) });
    expect(calls[0]).toMatchObject({ method: "post", url: "/api/user/chat/event_user_send_event_msg" });
    expect(fields(calls[0]!.data)).toEqual([["event_user_id", "55"], ["msg", "ألف مبروك"], ["image", "File(p.jpg)"]]);
  });

  it("send image only: no empty msg field", async () => {
    respondWith({});
    await guestPagesService.sendChatMessage({ isCustom: false, userId: 55, image: new File(["x"], "p.jpg", { type: "image/jpeg" }) });
    expect(fields(calls[0]!.data).map(([k]) => k)).toEqual(["event_user_id", "image"]);
  });

  it("memories by guest code use event_code_memory, by QR uu_id use memories/memories", async () => {
    respondWith({ memories: [], event_user_id: 55 });
    await guestPagesService.getMemories("a4k9x2", false);
    await guestPagesService.getMemories("550e8400-e29b-41d4-a716-446655440000", false);
    expect(calls.map((c) => c.url)).toEqual([
      "/api/user/memories/event_code_memory/a4k9x2",
      "/api/user/memories/memories/550e8400-e29b-41d4-a716-446655440000",
    ]);
  });

  it("send_memories: several images as images[] + event_user_id, no time limit", async () => {
    respondWith({ success: "You add data success" });
    const img = (n: string) => new File(["x"], n, { type: "image/jpeg" });
    await guestPagesService.sendMemories({ isCustom: false, userId: 55, images: [img("a.jpg"), img("b.jpg")] });
    expect(calls[0]).toMatchObject({ method: "post", url: "/api/user/memories/send_memories", timeout: 0 });
    expect(fields(calls[0]!.data)).toEqual([["images[]", "File(a.jpg)"], ["images[]", "File(b.jpg)"], ["event_user_id", "55"]]);
  });

  it("voice_msgs: GET /api/user/chat/voice_msgs/{event_user_id} and reads event_voice.data", async () => {
    respondWith({ event_voice: { current_page: 1, data: [{ id: 12, voice: "https://x/storage/voices/sample.mp3" }], per_page: 15 } });
    const voices = await guestPagesService.getVoiceMessages(55);
    expect(calls[0]!.url).toBe("/api/user/chat/voice_msgs/55");
    expect(voices).toEqual([{ id: 12, voice: "https://x/storage/voices/sample.mp3" }]);
  });

  it("private invitations keep their own endpoints and fields", async () => {
    respondWith({});
    await guestPagesService.getChat("k9", true);
    await guestPagesService.sendChatMessage({ isCustom: true, userId: "k9", msg: "hi" });
    await guestPagesService.getMemories("k9", true);
    await guestPagesService.sendMemories({ isCustom: true, userId: 7, images: [new File(["x"], "a.jpg", { type: "image/jpeg" })] });
    expect(calls.map((c) => c.url)).toEqual([
      "/api/user/chat/custom_msgs/k9",
      "/api/user/chat/event_user_send_custom_msg",
      "/api/user/memories/custom_memories/k9",
      "/api/user/memories/send_custom_memories",
    ]);
    expect(fields(calls[1]!.data)).toEqual([["custom_user_id", "k9"], ["msg", "hi"]]);
    expect(fields(calls[3]!.data)).toEqual([["images[0]", "File(a.jpg)"], ["custom_user_id", "7"]]);
  });
});

describe("field helpers", () => {
  it("user_sent: 1/true = event owner, 0/false = guest", () => {
    expect([1, true, "1", 0, false, undefined].map((v) => isFromEventOwner({ user_sent: v }))).toEqual([true, true, true, false, false, false]);
  });
  it("memory image prefers image_url (doc) and falls back to file", () => {
    expect(memoryImageUrl({ id: 1, image_url: "a.jpg", file: "b.jpg" })).toBe("a.jpg");
    expect(memoryImageUrl({ id: 1, file: "b.jpg" })).toBe("b.jpg");
  });
  it("event image prefers image (doc), ignores the backend's no-image placeholder", () => {
    expect(eventImageUrl({ image: "https://x/e.jpg" })).toBe("https://x/e.jpg");
    expect(eventImageUrl({ file: "https://mazoom.online/img/no-image.png" })).toBe("");
  });
  it("tells a QR uu_id from a guest code", () => {
    expect(isQrUuid("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isQrUuid("a4k9x2")).toBe(false);
  });
  it("translates the backend's English business-rule errors", () => {
    expect(translateGuestApiError("you have limit images 2")).toBe("وصلت للحد الأقصى للصور في المحادثة (2)");
    expect(translateGuestApiError("you must enter msg or image")).toBe("اكتب رسالة أو اختر صورة");
    expect(translateGuestApiError("QR is expired")).toContain("غير صالح");
    expect(translateGuestApiError("other")).toBe("other");
  });
});
