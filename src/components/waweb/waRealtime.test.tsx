import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }) }));
vi.mock("@/constants/env", async (orig) => {
  const mod = await orig<typeof import("@/constants/env")>();
  return { ...mod, ENV: { ...mod.ENV, WA_WEB_SOCKET_URL: "https://mazoom.online" } };
});
// a fake Socket.IO client: the test fires the server's events
type Handler = (payload?: unknown) => void;
const handlers = new Map<string, Handler>();
const emitted: unknown[][] = [];
let ioArgs: unknown[] = [];
vi.mock("socket.io-client", () => ({
  io: (...args: unknown[]) => {
    ioArgs = args;
    return { on: (ev: string, fn: Handler) => handlers.set(ev, fn), emit: (...a: unknown[]) => emitted.push(a), disconnect: vi.fn() };
  },
}));

import { api } from "@/lib/axios";
import { applyWaStatusUpdates, isForSession, normalizeWaMessage, upsertWaChats, upsertWaMessages } from "@/components/waweb/waRealtime";
import { WhatsappWebView } from "@/components/waweb/WhatsappWebView";

const JID = "201206610346@s.whatsapp.net";
const gets: string[] = [];
const originalAdapter = api.defaults.adapter;
beforeEach(() => {
  gets.length = 0;
  handlers.clear();
  emitted.length = 0;
  Element.prototype.scrollIntoView = vi.fn();
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    const url = config.url ?? "";
    gets.push(url);
    if (url === "/admin/wa_web/sessions") return ok({ data: [{ id: 12, session_key: "sed", status: "connected" }] });
    if (url.endsWith("/status")) return ok({ data: { session_key: "sed", state: "connected", name: "Ahmed", phone: "201206610346" } });
    if (url.endsWith("/chats")) return ok({ data: [{ id: 1, jid: JID, name: "أحمد", phone: "201206610346", unread_count: 0, last_message_at: "2027-01-01T13:00:00Z" }] });
    if (url.includes("/messages")) return ok({ data: [{ id: 1200, message_id: "OLD", jid: JID, from_me: false, message_type: "text", body: "أهلاً", status: "read", message_timestamp: "2027-01-01T13:00:00Z" }] });
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

describe("wa web realtime helpers", () => {
  it("upserts messages by message_id, oldest first, never wiping a media_url", () => {
    const list = [
      { id: 1, message_id: "A", from_me: true, message_type: "image", media_url: "https://x/a.jpg", message_timestamp: "2027-01-01T10:00:00Z" },
    ];
    const out = upsertWaMessages(list, [
      { id: 0, message_id: "A", from_me: true, message_type: "image", media_url: null, status: "delivered" },
      { id: 0, message_id: "B", from_me: false, body: "hi", timestamp: 1798800000 },
    ]);
    expect(out.map((m) => [m.message_id, m.media_url ?? null, m.status ?? null])).toEqual([
      ["A", "https://x/a.jpg", "delivered"],
      ["B", null, null],
    ]);
    expect(out[1].message_timestamp).toBe(new Date(1798800000 * 1000).toISOString());
    expect(normalizeWaMessage({ id: 1, from_me: 0, message_timestamp: "x", timestamp: 5 }).message_timestamp).toBe("x");
  });

  it("upserts chats by jid, newest first; updates ticks; filters by session", () => {
    const chats = upsertWaChats(
      [{ id: 1, jid: "a", last_message_at: "2027-01-01T10:00:00Z" }, { id: 2, jid: "b", last_message_at: "2027-01-01T11:00:00Z" }],
      [{ id: 1, jid: "a", last_message: "new", unread_count: 2, last_message_at: "2027-01-01T12:00:00Z" }]
    );
    expect(chats.map((c) => [c.jid, c.unread_count ?? 0])).toEqual([["a", 2], ["b", 0]]);
    const list = [{ id: 1, message_id: "A", from_me: true, status: "sent" }];
    expect(applyWaStatusUpdates(list, [{ message_id: "A", status: "read" }])[0].status).toBe("read");
    expect(applyWaStatusUpdates(list, [{ message_id: "Z", status: "read" }])).toBe(list);
    expect(isForSession({ sessionId: "sed" }, "sed")).toBe(true);
    expect(isForSession({ sessionId: "other" }, "sed")).toBe(false);
    expect(isForSession({}, "sed")).toBe(true);
  });
});

describe("wa web page over the socket", () => {
  it("connects as the doc says and shows incoming media, new chats' messages and ticks without refetching", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <WhatsappWebView />
      </QueryClientProvider>
    );
    // open the chat
    (await screen.findByText("أحمد")).click();
    await screen.findByText("أهلاً");
    await waitFor(() => expect(handlers.has("messages.upsert")).toBe(true));
    expect(ioArgs).toEqual(["https://mazoom.online", { path: "/socket.io", transports: ["websocket", "polling"] }]);
    act(() => handlers.get("connect")!());
    expect(emitted).toContainEqual(["join_session", "sed"]);
    await waitFor(() => expect(gets.filter((u) => u.includes("/messages")).length).toBeGreaterThan(0));
    const before = gets.length;

    // another session's event is ignored
    act(() => handlers.get("messages.upsert")!({ sessionId: "other", type: "notify", messages: [{ id: 0, message_id: "X", jid: JID, from_me: false, body: "ليس لي" }] }));
    // an image sent from the phone (append), with its media_url
    act(() =>
      handlers.get("messages.upsert")!({
        sessionId: "sed",
        type: "append",
        messages: [{ message_id: "3EB0", jid: JID, from_me: true, message_type: "image", body: "[image]", media_url: "https://mazoom.online/uploads/wa_web/wa_3EB0.jpg", status: "sent", timestamp: 1798810716 }],
      })
    );
    const img = await waitFor(() => {
      const el = document.querySelector<HTMLImageElement>('img[src="https://mazoom.online/uploads/wa_web/wa_3EB0.jpg"]');
      expect(el).not.toBeNull();
      return el!;
    });
    expect(img).toBeTruthy();
    expect(screen.queryByText("ليس لي")).toBeNull();
    expect(screen.queryByText("[image]")).toBeNull();

    // a sticker, then the tick of the image
    act(() => handlers.get("messages.upsert")!({ sessionId: "sed", messages: [{ message_id: "ST", jid: JID, from_me: false, message_type: "sticker", body: "[sticker]", media_url: "https://mazoom.online/uploads/wa_web/st.webp", timestamp: 1798810720 }] }));
    expect(await screen.findByAltText("ملصق")).toBeTruthy();
    act(() => handlers.get("messages.update")!({ sessionId: "sed", updates: [{ message_id: "3EB0", status: "read" }] }));
    await waitFor(() =>
      expect(qc.getQueryData<Array<{ message_id?: string; status?: string }>>(["wa-web", "messages", "sed", JID])?.find((m) => m.message_id === "3EB0")?.status).toBe("read")
    );

    // the messages themselves needed no request; the new ones reload the chats list, once for the burst
    await waitFor(() => expect(gets.slice(before)).toEqual(["/admin/wa_web/sessions/sed/chats"]));
    await new Promise((res) => setTimeout(res, 600));
    expect(gets.slice(before)).toEqual(["/admin/wa_web/sessions/sed/chats"]);
  });
});
