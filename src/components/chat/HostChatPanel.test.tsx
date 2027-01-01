import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() }) }));
vi.mock("@/lib/echo", () => ({ getEcho: () => new Promise(() => {}) }));

import { api } from "@/lib/axios";
import { HostChatPanel } from "@/components/chat/HostChatPanel";

type Sent = { fields: string[]; timeout?: number; progress: boolean };
const sent: Sent[] = [];
let resolveUpload: ((v: unknown) => void) | null = null;
const originalAdapter = api.defaults.adapter;
beforeEach(() => {
  sent.length = 0;
  Element.prototype.scrollIntoView = vi.fn();
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    if (config.url === "/api/admin/user_chat/send_message") {
      const fd = config.data as FormData;
      sent.push({
        fields: [...fd.entries()].map(([k, v]) => (typeof v === "string" ? k : `${k}(${(v as File).name})`)),
        timeout: config.timeout,
        progress: typeof config.onUploadProgress === "function",
      });
      // report half the upload, then wait for the test to finish it
      config.onUploadProgress?.({ loaded: 50, total: 100, bytes: 50, lengthComputable: true });
      await new Promise((res) => (resolveUpload = res));
      return ok({ data: { id: 900, msg: "", is_admin: true, created_at: new Date().toISOString() } });
    }
    if (config.url?.startsWith("/api/admin/user_chat/messages/"))
      return ok({
        data: {
          user: { id: 1602, name: "ابتهاج", mobile: "558411012", email: null, is_paid: "not_paid", payment_type: "key_net" },
          messages: { data: [], current_page: 1, last_page: 1 },
        },
      });
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderChat = () => render(<HostChatPanel peer={{ id: 55, name: "سعيد محمد", mobile: "01034433148" } as never} />);
const fileInput = (accept: RegExp) =>
  [...document.querySelectorAll<HTMLInputElement>('input[type="file"]')].find((i) => accept.test(i.accept))!;
const pick = (input: HTMLInputElement, files: File[]) => {
  // a real <input type=file>: its list empties once value is reset, like the browser does
  let list: File[] = files;
  Object.defineProperty(input, "files", { configurable: true, get: () => list });
  Object.defineProperty(input, "value", { configurable: true, get: () => "", set: () => { list = []; } });
  fireEvent.change(input);
};

describe("host chat attachments", () => {
  it("keeps picked images (the input is cleared right after) and sends them with no time limit and a progress", async () => {
    renderChat();
    await waitFor(() => expect(document.querySelector('input[type="file"]')).not.toBeNull());
    pick(fileInput(/^image/), [new File(["a"], "one.png", { type: "image/png" }), new File(["b"], "two.jpg", { type: "image/jpeg" })]);
    fireEvent.click(await screen.findByTitle("إرسال"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].fields).toEqual(["user_id", "client_msg_id", "quality", "images[](one.png)", "images[](two.jpg)"]);
    expect(sent[0].timeout).toBe(0);
    expect(sent[0].progress).toBe(true);
    // the sending bubble shows the upload progress until the server answers
    expect(await screen.findByText("50%")).toBeTruthy();
    await act(async () => resolveUpload?.(null));
    await waitFor(() => expect(screen.queryByText("50%")).toBeNull());
  });

  it("sends a video the same way", async () => {
    renderChat();
    await waitFor(() => expect(document.querySelector('input[type="file"]')).not.toBeNull());
    pick(fileInput(/^video/), [new File(["v"], "clip.mp4", { type: "video/mp4" })]);
    fireEvent.click(await screen.findByTitle("إرسال"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].fields).toEqual(["user_id", "client_msg_id", "quality", "video(clip.mp4)"]);
    expect(sent[0].timeout).toBe(0);
    await act(async () => resolveUpload?.(null));
  });
});

describe("host chat user info", () => {
  it("hands data.user of the messages endpoint (payment status and type) to the top slot", async () => {
    render(
      <HostChatPanel
        peer={{ id: 1602, name: "ابتهاج", mobile: "558411012" } as never}
        topSlot={(user) => <p data-testid="slot">{user ? `${user.is_paid} / ${user.payment_type}` : "loading"}</p>}
      />
    );
    expect(screen.getByTestId("slot").textContent).toBe("loading");
    await waitFor(() => expect(screen.getByTestId("slot").textContent).toBe("not_paid / key_net"));
  });
});
