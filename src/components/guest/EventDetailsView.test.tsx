import type React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it } from "vitest";
import { api } from "@/lib/axios";
import type { QrDetailsResponse } from "@/types";
import { EventDetailsView, guestAnswer, mapUrl, replyText, toCount, usableMedia } from "@/components/guest/EventDetailsView";

// The sample the backend returns for GET /qr_details/v140j7 (no answer yet)
const SAMPLE: QrDetailsResponse = {
  event_user: {
    name: "المكرمة / نوف العنزان",
    mobile: "966597560634",
    users_count: 1,
    scan_count: 0,
    accept_count: 0,
    suit_num: 0,
    event: {
      title: "بمشاعر ملئيه بالفرح و السرور تتشرف أماني محمد العنزان بدعوتكم لحضور حفل زواج إبنها عبـــــد العزيز علــــى ســـــارة",
      file: "https://mazoom.online/img/no-image.png",
      lat: "24.5561544",
      long: "46.6198667",
      first_name: "first_name",
      last_name: "last_name",
      video: null,
      pdf: "https://mazoom.online/img/no-image.png",
      send_type: null,
    },
  },
  qr_link: null,
  accept_event: { action: null, msg: null, users_count: null, new_users_count: null },
  yes_receive_congratulation: { type: null, name: null, mobile: null, message: null, reply: null },
  yes_reply_congratulation: null,
  apologize_messages: { type: null, name: null, mobile: null, message: null, reply: null },
  check_receive_apology: false,
  show_btns_status: true,
  event_voice: null,
};

const ACCEPTED: QrDetailsResponse = {
  ...SAMPLE,
  event_user: {
    ...SAMPLE.event_user,
    users_count: 4,
    accept_count: 3,
    scan_count: 2,
    suit_num: 12,
    event: { ...SAMPLE.event_user!.event, file: "/storage/events/card.jpg", pdf: "https://mazoom.online/storage/events/card.pdf" },
  },
  qr_link: "https://mazoom.online/storage/qr/v140j7.png",
  accept_event: { action: "accept_event", msg: "تم قبول الدعوة", users_count: 3, new_users_count: 3 },
  yes_receive_congratulation: { type: "text", name: "نوف", mobile: null, message: "ألف مبروك", reply: [{ message: "الله يبارك فيك" }] },
  event_voice: "/storage/voices/v1.webm",
  show_btns_status: false,
};

const requested: string[] = [];
const originalAdapter = api.defaults.adapter;
function backend(body: QrDetailsResponse | 404) {
  api.defaults.adapter = async (config) => {
    requested.push(`${config.method?.toUpperCase()} ${config.url}`);
    if (body === 404) {
      return Promise.reject(
        Object.assign(new Error("Not Found"), { isAxiosError: true, config, response: { status: 404, data: { message: "Not Found" }, headers: {}, config } })
      );
    }
    return { data: body, status: 200, statusText: "OK", headers: {}, config };
  };
}
const renderPage = (ui: React.ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const link = (name: string) => screen.getByRole("link", { name }).getAttribute("href");

afterEach(() => {
  cleanup();
  requested.length = 0;
  api.defaults.adapter = originalAdapter;
});

describe("event-details helpers", () => {
  it("reads counts, media and replies in every shape the backend sends", () => {
    expect(toCount("3")).toBe(3);
    expect(toCount(null)).toBe(0);
    expect(usableMedia("https://mazoom.online/img/no-image.png")).toBe("");
    expect(usableMedia("/storage/a.jpg")).toMatch(/^https?:\/\/.+\/storage\/a\.jpg$/);
    expect(replyText("شكراً")).toBe("شكراً");
    expect(replyText({ message: "شكراً" })).toBe("شكراً");
    expect(replyText([{ message: "شكراً" }])).toBe("شكراً");
    expect(replyText(null)).toBe("");
  });

  it("works out the guest's answer", () => {
    expect(guestAnswer(SAMPLE)).toBe("pending");
    expect(guestAnswer(ACCEPTED)).toBe("accepted");
    expect(guestAnswer({ ...SAMPLE, accept_event: { action: "refuse_event" } })).toBe("refused");
    expect(guestAnswer({ ...SAMPLE, apologize_messages: { message: "معذرة" } })).toBe("refused");
  });

  it("builds a maps link only from real coordinates", () => {
    expect(mapUrl("24.55", "46.61")).toBe("https://www.google.com/maps/search/?api=1&query=24.55,46.61");
    expect(mapUrl(null, "46.61")).toBe("");
    expect(mapUrl("abc", "46.61")).toBe("");
  });
});

describe("/event-details/[id]", () => {
  it("shows the sample: guest, seats, no table yet, and a link to answer the invitation", async () => {
    backend(SAMPLE);
    renderPage(<EventDetailsView code="v140j7" />);
    expect(await screen.findByRole("heading", { level: 1, name: "المكرمة / نوف العنزان" })).toBeTruthy();
    expect(requested).toEqual(["GET /qr_details/v140j7"]);
    expect(screen.getByText(/بمشاعر ملئيه بالفرح/)).toBeTruthy();
    expect(screen.getByText("+966597560634")).toBeTruthy();
    expect(screen.getByText("بانتظار ردك")).toBeTruthy();
    expect(screen.getByText("لم تُحدد بعد")).toBeTruthy();
    expect(screen.getByText("دخل 0 من 1")).toBeTruthy();
    expect(link("الرد على الدعوة")).toBe("/event-login/v140j7");
    expect(link("الاتجاهات إلى مكان المناسبة")).toContain("query=24.5561544,46.6198667");
    // "no-image.png" stand-ins are not shown as an invitation image or a PDF
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("link", { name: "فتح الدعوة بصيغة PDF" })).toBeNull();
    expect(screen.queryByText("رسائلك")).toBeNull();
  });

  it("shows an answered pass: table, entries, QR, PDF, the greeting with the owner's reply and the voice note", async () => {
    backend(ACCEPTED);
    const { container } = renderPage(<EventDetailsView code="v140j7" />);
    expect(await screen.findByText("تم تأكيد الحضور")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.getByText("دخل 2 من 4")).toBeTruthy();
    expect(screen.getByRole("img", { name: "رمز الدخول" }).getAttribute("src")).toBe("https://mazoom.online/storage/qr/v140j7.png");
    expect(link("تحميل الرمز")).toBe("https://mazoom.online/storage/qr/v140j7.png");
    expect(link("فتح الدعوة بصيغة PDF")).toBe("https://mazoom.online/storage/events/card.pdf");
    expect(screen.getByText("ألف مبروك")).toBeTruthy();
    expect(screen.getByText("الله يبارك فيك")).toBeTruthy();
    expect(container.querySelector("audio")?.getAttribute("src")).toMatch(/\/storage\/voices\/v1\.webm$/);
    // 4 seats, 2 entered
    expect(container.querySelectorAll("ol li")).toHaveLength(4);
    // show_btns_status: false → no link to answer
    expect(screen.queryByRole("link", { name: /الرد على الدعوة|فتح الدعوة$/ })).toBeNull();
  });

  it("shows the apology and its reply", async () => {
    backend({ ...SAMPLE, accept_event: { action: "refuse_event" }, apologize_messages: { message: "معذرة، عندي سفر", reply: "ولا يهمك" } });
    renderPage(<EventDetailsView code="v140j7" />);
    expect(await screen.findByText("اعتذرت عن الحضور")).toBeTruthy();
    expect(screen.getByText("معذرة، عندي سفر")).toBeTruthy();
    expect(screen.getByText("ولا يهمك")).toBeTruthy();
    expect(link("فتح الدعوة")).toBe("/event-login/v140j7");
  });

  it("explains a wrong link instead of an error", async () => {
    backend(404);
    renderPage(<EventDetailsView code="zzzzzz" />);
    expect(await screen.findByRole("heading", { name: "الرابط غير صحيح" })).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
