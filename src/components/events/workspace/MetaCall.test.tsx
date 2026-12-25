import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";

vi.mock("react-hot-toast", () => ({
  default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), loading: vi.fn() }),
}));

// --- realtime channel double: what the backend would broadcast after Meta's webhook ---
const listeners = new Map<string, (e: unknown) => void>();
const leave = vi.fn();
vi.mock("@/lib/echo", () => ({
  getEcho: () =>
    Promise.resolve({
      private: (name: string) => ({
        listen(event: string, cb: (e: unknown) => void) {
          listeners.set(`${name}${event}`, cb);
          return this;
        },
        stopListening(event: string) {
          listeners.delete(`${name}${event}`);
          return this;
        },
      }),
      leave,
    }),
}));

import toast from "react-hot-toast";
import { api } from "@/lib/axios";
import { MetaCallTools } from "@/components/events/workspace/MetaCallTools";
import { META_CALL_CHANNEL, META_CALL_EVENT } from "@/components/events/workspace/metaCallEvents";
import { MIC_ERROR, NO_ANSWER_MS } from "@/components/events/workspace/useMetaCall";
import { MetaCallError, metaCallErrorMessage, metaCallService, readMetaCallAbility, toWaPhone } from "@/services/metaCall.service";

const emit = (payload: unknown) => act(async () => listeners.get(`${META_CALL_CHANNEL}${META_CALL_EVENT}`)?.(payload));

// --- backend double ---
type Call = { method: string; url: string; params?: Record<string, unknown>; body?: Record<string, unknown> };
let calls: Call[] = [];
let permissionData: unknown;
let connectReply: () => Promise<{ status: number; data: unknown }>;
const originalAdapter = api.defaults.adapter;
const ok = (data: unknown) => ({ status: true, http_code: 200, data });

beforeEach(() => {
  calls = [];
  permissionData = { permission: { status: "permanent" }, actions: [{ action_name: "start_call", can_perform_action: true }] };
  connectReply = async () => ({ status: 200, data: ok({ messaging_product: "whatsapp", calls: [{ id: "wacid.1" }], success: true }) });
  api.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const body = typeof config.data === "string" ? JSON.parse(config.data) : undefined;
    calls.push({ method: config.method!, url: config.url!, params: config.params, body });
    const res = (data: unknown, status = 200) => {
      const r = { data, status, statusText: "", headers: {}, config };
      if (status >= 400) throw Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, config, response: r });
      return r;
    };
    if (config.url === "/admin/whatsapp_call/permission") return res(ok(permissionData));
    if (config.url === "/admin/whatsapp_call/connect") {
      const r = await connectReply();
      return res(r.data, r.status);
    }
    return res(ok({ success: true }));
  };
});

// --- microphone + WebRTC doubles ---
type FakeTrack = { enabled: boolean; stop: ReturnType<typeof vi.fn> };
let micTrack: FakeTrack;
const getUserMedia = vi.fn();
const pcs: FakePC[] = [];
class FakePC {
  localDescription: { type: string; sdp: string } | null = null;
  remote: { type: string; sdp: string } | null = null;
  signalingState = "stable";
  iceGatheringState = "new";
  connectionState = "new";
  closed = false;
  ontrack: ((e: unknown) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  constructor(readonly config: RTCConfiguration) {
    pcs.push(this);
  }
  addTrack = vi.fn();
  addEventListener() {}
  removeEventListener() {}
  async createOffer() {
    return { type: "offer", sdp: "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n" };
  }
  async setLocalDescription(d: { type: string; sdp: string }) {
    this.signalingState = "have-local-offer";
    this.iceGatheringState = "complete";
    this.localDescription = { type: d.type, sdp: `${d.sdp}a=candidate:1 1 udp 2122260223 192.168.1.5 50000 typ host\r\n` };
  }
  async setRemoteDescription(d: { type: string; sdp: string }) {
    this.remote = d;
    this.signalingState = "stable";
    // media starts flowing once Meta's answer is applied
    this.ontrack?.({ streams: [{ id: "remote" }], track: {} });
    this.connectionState = "connected";
    this.onconnectionstatechange?.();
  }
  close() {
    this.closed = true;
    this.connectionState = "closed";
  }
}

beforeEach(() => {
  pcs.length = 0;
  listeners.clear();
  leave.mockClear();
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.success).mockClear();
  micTrack = { enabled: true, stop: vi.fn() };
  getUserMedia.mockReset();
  getUserMedia.mockResolvedValue({ getTracks: () => [micTrack], getAudioTracks: () => [micTrack] });
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
  vi.stubGlobal("RTCPeerConnection", FakePC);
  HTMLMediaElement.prototype.play = vi.fn(() => Promise.resolve());
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  api.defaults.adapter = originalAdapter;
});

const renderTools = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MetaCallTools phone="+965 9884-0907" phoneSettingId="11" guestName="أحمد" />
    </QueryClientProvider>
  );
const posted = (url: string) => calls.filter((c) => c.method === "post" && c.url === url);
const callWindow = () => screen.getByRole("dialog", { name: "أحمد" });
const callStatus = () => within(callWindow()).getByRole("status").textContent;

async function checkPermission() {
  fireEvent.click(screen.getByRole("button", { name: /فحص إذن الاتصال/ }));
  await waitFor(() => expect(calls.some((c) => c.url === "/admin/whatsapp_call/permission")).toBe(true));
}
/** Checks permission, presses «اتصال» and waits until Meta has the call (connect answered) */
async function placeCall() {
  renderTools();
  await checkPermission();
  fireEvent.click(await screen.findByRole("button", { name: "اتصال" }));
  await waitFor(() => expect(callStatus()).toBe("جاري الاتصال عبر واتساب..."));
  await waitFor(() => expect(listeners.size).toBe(1));
}

describe("metaCall.service helpers", () => {
  it("reads the permission the way the backend doc describes", () => {
    expect(readMetaCallAbility({ permission: { status: "permanent" }, actions: [{ action_name: "start_call", can_perform_action: true }] })).toMatchObject({
      allowed: true,
      canCall: true,
    });
    expect(readMetaCallAbility({ permission: { status: "temporary" } })).toMatchObject({ allowed: true, canCall: true });
    // allowed, but Meta says no call can start right now (limits)
    expect(readMetaCallAbility({ permission: { status: "permanent" }, actions: [{ action_name: "start_call", can_perform_action: false }] })).toMatchObject({
      allowed: true,
      canCall: false,
    });
    expect(
      readMetaCallAbility({ permission: { status: "no_permission" }, actions: [{ action_name: "send_call_permission_request", can_perform_action: true }] })
    ).toMatchObject({ allowed: false, canCall: false, canRequest: true });
  });

  it("sends the customer's number as digits with the country code", () => {
    expect(toWaPhone("+965 9884-0907")).toBe("96598840907");
    expect(toWaPhone("00201206610346")).toBe("201206610346");
    expect(toWaPhone("201206610346")).toBe("201206610346");
  });

  it("shows Meta's reason for a failure, wrapped as status:false (HTTP 200 or 400)", async () => {
    connectReply = async () => ({
      status: 400,
      data: { status: false, http_code: 400, data: { error: { message: "Parameter value is not valid", code: 131009, error_data: { details: "Missing session parameter" } } } },
    });
    const err400 = await metaCallService.connect("1", 11, "v=0").catch((e) => e);
    expect(metaCallErrorMessage(err400, "x")).toBe("Missing session parameter");

    connectReply = async () => ({ status: 200, data: { status: false, http_code: 400, data: { error: { message: "Recipient not allowed" } } } });
    const err200 = await metaCallService.connect("1", 11, "v=0").catch((e) => e);
    expect(err200).toBeInstanceOf(MetaCallError);
    expect(metaCallErrorMessage(err200, "x")).toBe("Recipient not allowed");
  });
});

describe("MetaCallTools — permission", () => {
  it("checks with the normalized number and new_settings id, and offers «اتصال» when allowed", async () => {
    renderTools();
    await checkPermission();
    expect(calls[0]!.params).toEqual({ phone: "96598840907", phone_numer_id: 11 });
    expect(await screen.findByText("مسموح بالاتصال (دائم)")).toBeTruthy();
    expect(screen.getByRole("button", { name: "اتصال" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "طلب إذن الاتصال" })).toBeNull();
  });

  it("no permission: sends the mazoom_call_permission_ar template, then asks to re-check", async () => {
    permissionData = { permission: { status: "no_permission" }, actions: [{ action_name: "send_call_permission_request", can_perform_action: true }] };
    renderTools();
    await checkPermission();
    expect(await screen.findByText("لا يوجد إذن اتصال")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "اتصال" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "طلب إذن الاتصال" }));
    fireEvent.click(await screen.findByRole("button", { name: "تأكيد" }));
    await waitFor(() => expect(posted("/admin/whatsapp_call/request_permission")).toHaveLength(1));
    expect(posted("/admin/whatsapp_call/request_permission")[0]!.body).toEqual({
      phone: "96598840907",
      phone_numer_id: 11,
      template_name: "mazoom_call_permission_ar",
      language: "ar",
    });
    expect(await screen.findByText(/اضغط «فحص إذن الاتصال» مرة أخرى/)).toBeTruthy();
  });

  it("request limit reached: says so instead of offering the request", async () => {
    permissionData = {
      permission: { status: "no_permission" },
      actions: [
        {
          action_name: "send_call_permission_request",
          can_perform_action: false,
          limits: [
            { time_period: "PT24H", current_usage: 1, max_allowed: 1 },
            { time_period: "P7D", current_usage: 1, max_allowed: 2 },
          ],
        },
      ],
    };
    renderTools();
    await checkPermission();
    expect(await screen.findByText(/وصلت لحد طلبات الإذن حالياً \(24 ساعة: 1 من 1، 7 أيام: 1 من 2\)/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "طلب إذن الاتصال" })).toBeNull();
  });

  it("enable: callback permission on by default, off for receive-only numbers", async () => {
    renderTools();
    fireEvent.click(screen.getByRole("button", { name: "تفعيل المكالمات على الرقم" }));
    fireEvent.click(await screen.findByRole("button", { name: "تأكيد" }));
    await waitFor(() => expect(posted("/admin/whatsapp_call/enable")).toHaveLength(1));
    expect(posted("/admin/whatsapp_call/enable")[0]!.body).toEqual({
      phone_numer_id: 11,
      status: "ENABLED",
      call_icon_visibility: "DEFAULT",
      callback_permission_status: "ENABLED",
    });

    fireEvent.click(screen.getByRole("button", { name: "تفعيل المكالمات على الرقم" }));
    const dialog = (await screen.findByRole("heading", { name: "تفعيل المكالمات" })).closest('[role="dialog"]') as HTMLElement;
    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(within(dialog).getByRole("button", { name: "تأكيد" }));
    await waitFor(() => expect(posted("/admin/whatsapp_call/enable")).toHaveLength(2));
    expect(posted("/admin/whatsapp_call/enable")[1]!.body).toMatchObject({ callback_permission_status: "DISABLED" });
  });
});

describe("MetaCallTools — the call", () => {
  it("offer → connect, plays Meta's answer, mute, hang up → terminate", async () => {
    await placeCall();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    const pc = pcs[0]!;
    expect(pc.config.iceServers).toEqual([{ urls: "stun:stun.l.google.com:19302" }]);
    expect(pc.addTrack).toHaveBeenCalled();
    const connect = posted("/admin/whatsapp_call/connect")[0]!.body!;
    expect(connect).toMatchObject({ phone: "96598840907", phone_numer_id: 11, session: { sdp_type: "offer" } });
    // the offer is sent after ICE gathering, with its candidates
    expect((connect.session as { sdp: string }).sdp).toContain("a=candidate:");

    await emit({ call_id: "wacid.1", event: "connect", session: { sdp_type: "answer", sdp: "v=0 answer" } });
    expect(pc.remote).toEqual({ type: "answer", sdp: "v=0 answer" });
    await waitFor(() => expect(callStatus()).toBe("00:00"));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();

    const mute = within(callWindow()).getByRole("button", { name: "كتم الميكروفون" });
    fireEvent.click(mute);
    expect(micTrack.enabled).toBe(false);
    expect(within(callWindow()).getByRole("button", { name: "إلغاء كتم الميكروفون" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(within(callWindow()).getByRole("button", { name: "إنهاء المكالمة" }));
    await waitFor(() => expect(posted("/admin/whatsapp_call/action")).toHaveLength(1));
    expect(posted("/admin/whatsapp_call/action")[0]!.body).toEqual({ phone_numer_id: 11, call_id: "wacid.1", action: "terminate" });
    expect(micTrack.stop).toHaveBeenCalled();
    expect(pc.closed).toBe(true);
    expect(leave).toHaveBeenCalledWith(META_CALL_CHANNEL);
    expect(callStatus()).toBe("تم إنهاء المكالمة");
    expect(within(callWindow()).getByText(/مدة المكالمة 00:0\d/)).toBeTruthy();

    fireEvent.click(within(callWindow()).getAllByRole("button", { name: "إغلاق" })[0]!);
    expect(screen.queryByRole("dialog", { name: "أحمد" })).toBeNull();
  });

  it("an answer that arrives before connect replies is still applied", async () => {
    let release!: () => void;
    connectReply = () =>
      new Promise((resolve) => {
        release = () => resolve({ status: 200, data: ok({ calls: [{ id: "wacid.1" }] }) });
      });
    renderTools();
    await checkPermission();
    fireEvent.click(await screen.findByRole("button", { name: "اتصال" }));
    await waitFor(() => expect(posted("/admin/whatsapp_call/connect")).toHaveLength(1));
    await waitFor(() => expect(listeners.size).toBe(1));
    await emit({ call_id: "wacid.1", event: "connect", session: { sdp_type: "answer", sdp: "early" } });
    expect(pcs[0]!.remote).toBeNull();
    await act(async () => release());
    await waitFor(() => expect(pcs[0]!.remote).toEqual({ type: "answer", sdp: "early" }));
    await waitFor(() => expect(callStatus()).toBe("00:00"));
  });

  it("customer rejects: ends without sending terminate; other calls' events are ignored", async () => {
    await placeCall();
    await emit({ call_id: "wacid.other", status: "REJECTED" });
    expect(callStatus()).toBe("جاري الاتصال عبر واتساب...");
    await emit({ call_id: "wacid.1", status: "REJECTED" });
    await waitFor(() => expect(callStatus()).toBe("رفض العميل المكالمة"));
    expect(posted("/admin/whatsapp_call/action")).toHaveLength(0);
    expect(micTrack.stop).toHaveBeenCalled();
  });

  it("microphone refused: explains and never calls connect", async () => {
    getUserMedia.mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"));
    renderTools();
    await checkPermission();
    fireEvent.click(await screen.findByRole("button", { name: "اتصال" }));
    await waitFor(() => expect(callStatus()).toBe(MIC_ERROR));
    expect(posted("/admin/whatsapp_call/connect")).toHaveLength(0);
  });

  it("connect refused by Meta: shows the reason and frees the microphone", async () => {
    connectReply = async () => ({ status: 400, data: { status: false, http_code: 400, data: { error: { message: "Call permission not granted" } } } });
    renderTools();
    await checkPermission();
    fireEvent.click(await screen.findByRole("button", { name: "اتصال" }));
    await waitFor(() => expect(callStatus()).toBe("Call permission not granted"));
    expect(micTrack.stop).toHaveBeenCalled();
    expect(pcs[0]!.closed).toBe(true);
  });

  it("hanging up while Meta is still placing the call ends it there as soon as its id arrives", async () => {
    let release!: () => void;
    connectReply = () =>
      new Promise((resolve) => {
        release = () => resolve({ status: 200, data: ok({ calls: [{ id: "wacid.late" }] }) });
      });
    renderTools();
    await checkPermission();
    fireEvent.click(await screen.findByRole("button", { name: "اتصال" }));
    await waitFor(() => expect(posted("/admin/whatsapp_call/connect")).toHaveLength(1));
    fireEvent.click(within(callWindow()).getByRole("button", { name: "إنهاء المكالمة" }));
    expect(posted("/admin/whatsapp_call/action")).toHaveLength(0);
    await act(async () => release());
    await waitFor(() => expect(posted("/admin/whatsapp_call/action")).toHaveLength(1));
    expect(posted("/admin/whatsapp_call/action")[0]!.body).toMatchObject({ call_id: "wacid.late", action: "terminate" });
  });

  it("no answer within the limit: hangs up by itself", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await placeCall();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(NO_ANSWER_MS + 10);
    });
    await waitFor(() => expect(callStatus()).toBe("لم يتم الرد على المكالمة"));
    expect(posted("/admin/whatsapp_call/action")[0]!.body).toMatchObject({ call_id: "wacid.1", action: "terminate" });
  });

  it("leaving the page mid-call hangs up", async () => {
    await placeCall();
    cleanup();
    await waitFor(() => expect(posted("/admin/whatsapp_call/action")).toHaveLength(1));
    expect(micTrack.stop).toHaveBeenCalled();
  });
});
