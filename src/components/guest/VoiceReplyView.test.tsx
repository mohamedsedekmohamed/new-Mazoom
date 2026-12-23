import type React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/axios";
import type { GuestVoiceReply } from "@/services/guestPages.service";
import { VoiceReplyView, replySender, waveformBars } from "@/components/guest/VoiceReplyView";

const UU = "9b2f4c1e-7d3a-4b8e-a1f2-3c4d5e6f7a8b";
// The sample from the backend doc
const REPLY: GuestVoiceReply = {
  status: true,
  has_reply: true,
  voice: { id: 42, voice: "https://domain.com/storage/event_voices/filename.mp3", user_type: "user", created_at: "2026-12-23T01:55:00.000000Z" },
};

const requested: string[] = [];
const originalAdapter = api.defaults.adapter;
function backend(body: GuestVoiceReply | 404) {
  api.defaults.adapter = async (config) => {
    requested.push(`${config.method?.toUpperCase()} ${config.url}`);
    if (body === 404) {
      return Promise.reject(
        Object.assign(new Error("Not Found"), { isAxiosError: true, config, response: { status: 404, data: {}, headers: {}, config } })
      );
    }
    return { data: body, status: 200, statusText: "OK", headers: {}, config };
  };
}
const renderPage = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

beforeEach(() => {
  // jsdom has no media playback: play/pause just fire their events
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
    Object.defineProperty(this, "paused", { value: false, configurable: true });
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
    Object.defineProperty(this, "paused", { value: true, configurable: true });
    this.dispatchEvent(new Event("pause"));
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  requested.length = 0;
  api.defaults.adapter = originalAdapter;
});

describe("voice reply helpers", () => {
  it("draws the same waveform for the same reply, louder in the middle", () => {
    const bars = waveformBars(42);
    expect(bars).toHaveLength(44);
    expect(waveformBars(42)).toEqual(bars);
    expect(waveformBars(43)).not.toEqual(bars);
    expect(bars.every((v) => v > 0 && v <= 1)).toBe(true);
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(avg(bars.slice(16, 28))).toBeGreaterThan(avg([...bars.slice(0, 6), ...bars.slice(-6)]));
  });

  it("names who replied", () => {
    expect(replySender("user")).toBe("من صاحب المناسبة");
    expect(replySender(undefined)).toBe("من صاحب المناسبة");
    expect(replySender("admin")).toBe("من فريق معزوم");
  });
});

describe("/voice_reply/[id]", () => {
  it("plays the reply: play/pause, progress on the waveform, seeking, and a download link", async () => {
    backend(REPLY);
    const { container } = renderPage(<VoiceReplyView uuId={UU} />);
    expect(await screen.findByRole("heading", { name: "ردّ على تهنئتك الصوتية" })).toBeTruthy();
    expect(requested).toEqual([`GET /api/user/chat/voice_reply/${UU}`]);
    expect(screen.getByText("من صاحب المناسبة")).toBeTruthy();
    expect(screen.getByText(/^أُرسل /)).toBeTruthy();
    expect(screen.getByRole("link", { name: "تحميل الرد" }).getAttribute("href")).toBe(REPLY.voice!.voice);

    const audio = container.querySelector("audio")!;
    expect(audio.getAttribute("src")).toBe(REPLY.voice!.voice);

    // metadata: 40 seconds long
    Object.defineProperty(audio, "duration", { value: 40, configurable: true });
    fireEvent.loadedMetadata(audio);
    expect(screen.getByText("0:40")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "تشغيل الرد" }));
    expect(screen.getByRole("button", { name: "إيقاف مؤقت" })).toBeTruthy();

    // halfway: half of the bars are filled
    Object.defineProperty(audio, "currentTime", { value: 20, writable: true, configurable: true });
    fireEvent.timeUpdate(audio);
    expect(screen.getByText("0:20")).toBeTruthy();
    expect(container.querySelectorAll("span.bg-\\[\\#b08d57\\]")).toHaveLength(22);

    // seeking moves the audio
    fireEvent.change(screen.getByRole("slider", { name: "موضع التشغيل" }), { target: { value: "30" } });
    expect(audio.currentTime).toBe(30);

    fireEvent.click(screen.getByRole("button", { name: "إيقاف مؤقت" }));
    expect(screen.getByRole("button", { name: "تشغيل الرد" })).toBeTruthy();
  });

  it("offers the file when the browser can't play it", async () => {
    backend(REPLY);
    const { container } = renderPage(<VoiceReplyView uuId={UU} />);
    await screen.findByRole("heading", { name: "ردّ على تهنئتك الصوتية" });
    act(() => {
      container.querySelector("audio")!.dispatchEvent(new Event("error"));
    });
    expect(screen.getByRole("link", { name: "افتح الملف الصوتي" }).getAttribute("href")).toBe(REPLY.voice!.voice);
  });

  it("says when there is no reply yet", async () => {
    backend({ status: true, has_reply: false, voice: null });
    renderPage(<VoiceReplyView uuId={UU} />);
    expect(await screen.findByRole("heading", { name: "لم يصلك رد بعد" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("explains a wrong link (404 or status false)", async () => {
    backend(404);
    renderPage(<VoiceReplyView uuId="wrong" />);
    expect(await screen.findByRole("heading", { name: "الرابط غير صحيح" })).toBeTruthy();
    cleanup();

    backend({ status: false, message: "Not found" });
    renderPage(<VoiceReplyView uuId="wrong" />);
    expect(await screen.findByRole("heading", { name: "الرابط غير صحيح" })).toBeTruthy();
  });
});
