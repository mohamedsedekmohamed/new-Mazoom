import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { dismiss: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

import toast from "react-hot-toast";
import type { WaChat, WaMessage } from "@/services/waWeb.service";
import {
  findChatsWithNewMessages,
  findNewIncomingMessages,
  useWaNewMessageAlerts,
  waPreviewText,
} from "@/components/waweb/useWaNewMessageAlerts";

const chat = (jid: string, unread: number, last = "أهلاً", name: string | null = null): WaChat => ({
  id: jid.length,
  jid,
  phone: jid.split("@")[0],
  name,
  unread_count: unread,
  last_message: last,
});
const msg = (id: string, fromMe: boolean | number, body = "نص", type = "text"): WaMessage => ({
  id,
  message_id: id,
  from_me: fromMe,
  body,
  message_type: type,
});

// ---- Browser notification stub ----
const shown: { title: string; options?: NotificationOptions; instance: { onclick: (() => void) | null; close: () => void } }[] = [];
class FakeNotification {
  static permission: NotificationPermission = "default";
  static requestPermission = vi.fn(async () => {
    FakeNotification.permission = "granted";
    return "granted" as NotificationPermission;
  });
  onclick: (() => void) | null = null;
  close = vi.fn();
  constructor(title: string, options?: NotificationOptions) {
    shown.push({ title, options, instance: this });
  }
}

let away = false;
beforeEach(() => {
  shown.length = 0;
  away = false;
  FakeNotification.permission = "default";
  vi.stubGlobal("Notification", FakeNotification);
  vi.spyOn(document, "hasFocus").mockImplementation(() => !away);
  vi.mocked(toast).mockClear();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Props = Parameters<typeof useWaNewMessageAlerts>[0];
const setup = (initial: Partial<Props> = {}) => {
  const onOpenChat = vi.fn();
  const base: Props = { sessionKey: "s1", chats: undefined, activeJid: null, activeTitle: "", activeMessages: undefined, onOpenChat, ...initial };
  const hook = renderHook((p: Props) => useWaNewMessageAlerts(p), { initialProps: base });
  return { ...hook, onOpenChat, base };
};

describe("helpers", () => {
  it("turns media placeholders into labels and keeps plain text", () => {
    expect(waPreviewText("[audio]")).toBe("🎤 رسالة صوتية");
    expect(waPreviewText("[image]")).toBe("📷 صورة");
    expect(waPreviewText("", "video")).toBe("🎬 فيديو");
    expect(waPreviewText("السلام عليكم")).toBe("السلام عليكم");
    expect(waPreviewText(null)).toBe("رسالة جديدة");
    expect(waPreviewText("x".repeat(200))).toHaveLength(118);
  });

  it("finds chats whose unread count went up, including new chats", () => {
    const prev = new Map([
      ["a@s", 0],
      ["b@s", 2],
    ]);
    const next = [chat("a@s", 1), chat("b@s", 2), chat("c@s", 1), chat("d@s", 0)];
    expect(findChatsWithNewMessages(prev, next).map((c) => c.jid)).toEqual(["a@s", "c@s"]);
  });

  it("finds only new messages sent by the other side", () => {
    const prev = new Set(["1"]);
    const next = [msg("1", false), msg("2", true), msg("3", 0), msg("4", 1)];
    expect(findNewIncomingMessages(prev, next).map((m) => m.id)).toEqual(["3"]);
  });
});

describe("useWaNewMessageAlerts", () => {
  it("shows nothing for the first list, then a toast for a chat that got a new message", () => {
    const { rerender, base } = setup();
    rerender({ ...base, chats: [chat("a@s", 0), chat("b@s", 1)] });
    expect(toast).not.toHaveBeenCalled();

    rerender({ ...base, chats: [chat("a@s", 1, "[image]", "Ahmed"), chat("b@s", 1)] });
    expect(toast).toHaveBeenCalledTimes(1);
    expect(vi.mocked(toast).mock.calls[0]![1]).toMatchObject({ id: "wa-web-a@s" });
  });

  it("does not alert from the chats list for the open chat", () => {
    const { rerender, base } = setup({ activeJid: "a@s" });
    rerender({ ...base, chats: [chat("a@s", 0)] });
    rerender({ ...base, chats: [chat("a@s", 3)] });
    expect(toast).not.toHaveBeenCalled();
  });

  it("starts over when the session changes", () => {
    const { rerender, base } = setup();
    rerender({ ...base, chats: [chat("a@s", 0)] });
    rerender({ ...base, sessionKey: "s2", chats: [chat("a@s", 5)] });
    expect(toast).not.toHaveBeenCalled();
  });

  it("uses a browser notification when the user is away and allowed it, and opens the chat on click", () => {
    FakeNotification.permission = "granted";
    const { rerender, base, onOpenChat } = setup();
    rerender({ ...base, chats: [chat("201000@s.whatsapp.net", 0)] });
    away = true;
    rerender({ ...base, chats: [chat("201000@s.whatsapp.net", 1, "[audio]", "Mona")] });

    expect(toast).not.toHaveBeenCalled();
    expect(shown).toHaveLength(1);
    expect(shown[0]!.title).toBe("Mona");
    expect(shown[0]!.options).toMatchObject({ body: "🎤 رسالة صوتية", tag: "wa-web-201000@s.whatsapp.net" });
    vi.spyOn(window, "focus").mockImplementation(() => undefined);
    shown[0]!.instance.onclick?.();
    expect(onOpenChat).toHaveBeenCalledWith("201000@s.whatsapp.net");
  });

  it("falls back to a toast when away but notifications are not allowed", () => {
    const { rerender, base } = setup();
    rerender({ ...base, chats: [chat("a@s", 0)] });
    away = true;
    rerender({ ...base, chats: [chat("a@s", 1)] });
    expect(shown).toHaveLength(0);
    expect(toast).toHaveBeenCalledTimes(1);
  });

  it("shows one summary when many chats change at once", () => {
    const { rerender, base } = setup();
    const jids = ["a@s", "b@s", "c@s", "d@s", "e@s"];
    rerender({ ...base, chats: jids.map((j) => chat(j, 0)) });
    rerender({ ...base, chats: jids.map((j) => chat(j, 1)) });
    expect(toast).toHaveBeenCalledTimes(1);
    expect(vi.mocked(toast).mock.calls[0]![0]).toBe("💬 رسائل جديدة في 5 محادثات");
  });

  it("alerts for the open chat only when the user is away", () => {
    FakeNotification.permission = "granted";
    const { rerender, base } = setup({ activeJid: "a@s", activeTitle: "Ahmed" });
    rerender({ ...base, activeMessages: [msg("1", false)] });
    // looking at the chat: the message is on screen
    rerender({ ...base, activeMessages: [msg("1", false), msg("2", false, "شايفها")] });
    expect(shown).toHaveLength(0);
    expect(toast).not.toHaveBeenCalled();

    away = true;
    rerender({ ...base, activeMessages: [msg("1", false), msg("2", false), msg("3", true, "ردي"), msg("4", false, "تمام")] });
    expect(shown).toHaveLength(1);
    expect(shown[0]).toMatchObject({ title: "Ahmed", options: { body: "تمام" } });
  });

  it("remembers the sound choice and asks for notification permission", async () => {
    const { result } = setup();
    expect(result.current.soundOn).toBe(true);
    act(() => result.current.toggleSound());
    expect(result.current.soundOn).toBe(false);
    expect(localStorage.getItem("wa_web_alert_sound")).toBe("0");

    expect(result.current.permission).toBe("default");
    await act(() => result.current.requestPermission());
    expect(FakeNotification.requestPermission).toHaveBeenCalledTimes(1);
    expect(result.current.permission).toBe("granted");
  });
});
