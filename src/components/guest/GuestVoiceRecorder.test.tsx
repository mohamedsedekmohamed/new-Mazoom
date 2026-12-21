import type React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it } from "vitest";
import { api } from "@/lib/axios";
import { GuestVoiceRecorder } from "@/components/guest/GuestVoiceRecorder";

const urls: string[] = [];
const originalAdapter = api.defaults.adapter;
function backend(voices: { id: number; voice: string }[]) {
  api.defaults.adapter = async (config) => {
    urls.push(config.url!);
    return { data: { event_voice: { data: voices } }, status: 200, statusText: "OK", headers: {}, config };
  };
}
const renderWithQuery = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

afterEach(() => {
  cleanup();
  urls.length = 0;
  api.defaults.adapter = originalAdapter;
});

describe("voice greeting on the invitation page", () => {
  it("shows the sent greeting (voice_msgs) instead of the recorder, like the old page", async () => {
    backend([{ id: 12, voice: "https://x.com/storage/voices/sample.mp3" }]);
    const { container } = renderWithQuery(<GuestVoiceRecorder eventUserId={55} senderName="أحمد" />);
    expect(await screen.findByText("التهنئة الصوتية المرسلة 🎤")).toBeTruthy();
    expect(container.querySelector("audio")!.getAttribute("src")).toBe("https://x.com/storage/voices/sample.mp3");
    expect(screen.queryByText("بدء التسجيل الصوتي")).toBeNull();
    expect(urls).toEqual(["/api/user/chat/voice_msgs/55"]);
  });

  it("shows the recorder when nothing was sent yet", async () => {
    backend([]);
    renderWithQuery(<GuestVoiceRecorder eventUserId={55} senderName="أحمد" />);
    expect(await screen.findByText("بدء التسجيل الصوتي")).toBeTruthy();
  });

  it("private invitations don't call voice_msgs", async () => {
    backend([]);
    renderWithQuery(<GuestVoiceRecorder eventUserId={7} senderName="أحمد" isCustom />);
    expect(await screen.findByText("بدء التسجيل الصوتي")).toBeTruthy();
    expect(urls).toEqual([]);
  });
});
