import { describe, expect, it } from "vitest";
import { formatGuestDay, formatGuestTime } from "@/components/guest/guestFormat";

describe("guest date/time", () => {
  it("formats the API's 12h time with seconds", () => {
    expect(formatGuestTime("08:30:15 PM")).toBe("08:30 م");
    expect(formatGuestTime("09:15:00 AM")).toBe("09:15 ص");
    expect(formatGuestTime("08:00 PM")).toBe("08:00 م");
    expect(formatGuestTime("20:00")).toBe("20:00");
    expect(formatGuestTime(null)).toBe("");
  });
  it("labels today/yesterday and formats older days", () => {
    const now = new Date(2026, 11, 21, 18, 0);
    expect(formatGuestDay("2026-12-21", now)).toBe("اليوم");
    expect(formatGuestDay("2026-12-20", now)).toBe("أمس");
    expect(formatGuestDay("2026-12-19", now)).toBe(new Date(2026, 11, 19).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }));
    expect(formatGuestDay("2025-12-19", now)).toContain("2025");
  });
});
