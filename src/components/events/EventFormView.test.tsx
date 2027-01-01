import { useEffect } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ role: "admin" }) }));
vi.mock("react-hot-toast", () => ({ default: Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn() }) }));
vi.mock("@/components/events/EventMapPicker", () => ({ EventMapPicker: () => null }));
vi.mock("@/components/events/QrStampEditor", () => ({ QrStampEditor: () => null }));
// the add form needs a PDF: the stub hands one over as if it was uploaded
vi.mock("@/components/events/PdfBottomEditor", () => ({
  PdfBottomEditor: ({ onChange }: { onChange: (p: { pdf_bottom: number; pdf?: File }) => void }) => {
    useEffect(() => onChange({ pdf_bottom: 0, pdf: new File(["%PDF"], "card.pdf", { type: "application/pdf" }) }), [onChange]);
    return null;
  },
}));
// picks customer 9 as if it was searched for
vi.mock("@/components/events/form/UserSearchSelect", () => ({
  UserSearchSelect: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => {
    useEffect(() => {
      if (!value) onChange("9");
    }, [value, onChange]);
    return null;
  },
}));

import { api } from "@/lib/axios";
import { LocaleProvider } from "@/context/LocaleContext";
import { EventFormView } from "@/components/events/EventFormView";

const posts: { url: string; data: FormData }[] = [];
const originalAdapter = api.defaults.adapter;
let stored: Record<string, unknown> = {};
beforeEach(() => {
  posts.length = 0;
  api.defaults.adapter = async (config) => {
    const ok = (data: unknown) => ({ data, status: 200, statusText: "OK", headers: {}, config });
    if (config.method === "post") {
      posts.push({ url: config.url!, data: config.data as FormData });
      return ok({ success: "ok" });
    }
    if (config.url === "/admin/events/5") return ok({ Item: stored });
    return ok({});
  };
});
afterEach(() => {
  cleanup();
  api.defaults.adapter = originalAdapter;
});

const renderForm = (props: Parameters<typeof EventFormView>[0]) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <LocaleProvider>
        <EventFormView {...props} />
      </LocaleProvider>
    </QueryClientProvider>
  );
const sendingSelect = () => document.querySelector('select[name="sending_type"]') as HTMLSelectElement;
const submit = () => fireEvent.submit(document.querySelector("form")!);

describe("event form on the sending_type addresses", () => {
  it("edits an old_send event on /admin/events/old_send/:id while it keeps its type", async () => {
    stored = { id: 5, title: "حفل", user_id: 9, sending_type: "old_send" };
    renderForm({ mode: "edit", eventId: "5", backHref: "/dashboard/all-event" });
    await screen.findByDisplayValue("حفل");
    expect(sendingSelect().value).toBe("old_send");
    expect(sendingSelect().disabled).toBe(false);
    expect(screen.queryByText("المناسبة هتتنقل لقسم النوع الجديد في صفحة المناسبات")).toBeNull();
    submit();
    await waitFor(() => expect(posts.map((p) => p.url)).toEqual(["/admin/events/old_send/5"]));
  });

  it("changes the send type through the old address, which accepts it", async () => {
    stored = { id: 5, title: "حفل", user_id: 9, sending_type: "old_send" };
    renderForm({ mode: "edit", eventId: "5", backHref: "/dashboard/all-event" });
    await screen.findByDisplayValue("حفل");
    fireEvent.change(sendingSelect(), { target: { value: "new_send" } });
    expect(screen.getByText("المناسبة هتتنقل لقسم النوع الجديد في صفحة المناسبات")).toBeTruthy();
    submit();
    await waitFor(() => expect(posts.map((p) => p.url)).toEqual(["/admin/events/5"]));
    expect(posts[0].data.get("sending_type")).toBe("new_send");
  });

  it("keeps the old address, and the type free, for an event without one", async () => {
    stored = { id: 5, title: "حفل قديم", user_id: 9, sending_type: "not_available" };
    renderForm({ mode: "edit", eventId: "5", backHref: "/dashboard/all-event" });
    await screen.findByDisplayValue("حفل قديم");
    expect(sendingSelect().disabled).toBe(false);
    fireEvent.change(sendingSelect(), { target: { value: "new_send" } });
    submit();
    await waitFor(() => expect(posts.map((p) => p.url)).toEqual(["/admin/events/5"]));
    expect(posts[0].data.get("sending_type")).toBe("new_send");
  });

  it("adds on the picked section: preselected from the page, and following a change", async () => {
    const { unmount } = renderForm({ mode: "add", backHref: "/dashboard/all-event", defaultSendingType: "new_send" });
    expect(sendingSelect().value).toBe("new_send");
    expect(sendingSelect().disabled).toBe(false);
    fireEvent.change(sendingSelect(), { target: { value: "old_send" } });
    expect(sendingSelect().value).toBe("old_send");
    submit();
    await waitFor(() => expect(posts.map((p) => p.url)).toEqual(["/admin/events/old_send"]));
    unmount();
    renderForm({ mode: "add", backHref: "/dashboard/all-event" });
    expect(sendingSelect().value).toBe("");
  });
});
