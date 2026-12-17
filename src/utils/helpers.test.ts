import { describe, expect, it } from "vitest";
import { formatChatTime, resolveMediaUrl, safeExternalUrl } from "@/utils/helpers";
import { audioFileExtension } from "@/utils/audio";

describe("formatChatTime", () => {
  const now = new Date(2026, 11, 17, 3, 0); // local time
  it("shows only the time for today's messages", () => {
    const t = formatChatTime(new Date(2026, 11, 17, 0, 50).toISOString(), now, "en-US");
    expect(t).toBe("12:50 AM");
  });
  it("adds the day for older messages", () => {
    expect(formatChatTime(new Date(2026, 11, 16, 22, 50).toISOString(), now, "en-US")).toBe("December 16، 10:50 PM");
  });
  it("adds the year for messages from another year", () => {
    expect(formatChatTime(new Date(2025, 0, 2, 9, 5).toISOString(), now, "en-US")).toBe("January 2, 2025، 9:05 AM");
  });
  it("converts the API's UTC timestamp to local time (not shown raw)", () => {
    const utc = "2026-12-16T22:50:29.000000Z";
    const local = new Date(utc);
    expect(formatChatTime(utc, local, "en-US")).toBe(local.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
  });
  it("returns an empty string for missing or invalid values", () => {
    expect(formatChatTime(null)).toBe("");
    expect(formatChatTime("not a date")).toBe("");
  });
});

describe("safeExternalUrl", () => {
  it("keeps http(s) links and blocks javascript:/data: URLs from API data", () => {
    expect(safeExternalUrl("https://mazoom.online/uploads/a.ogg")).toBe("https://mazoom.online/uploads/a.ogg");
    expect(safeExternalUrl("javascript:alert(1)")).toBe("");
    expect(safeExternalUrl("data:text/html,<script>")).toBe("");
    expect(safeExternalUrl("not a url")).toBe("");
  });
});

describe("resolveMediaUrl", () => {
  it("prefixes relative paths with the API base and leaves absolute ones alone", () => {
    expect(resolveMediaUrl("uploads/x.png", "https://mazoom.online/")).toBe("https://mazoom.online/uploads/x.png");
    expect(resolveMediaUrl("https://cdn.x/y.png", "https://mazoom.online")).toBe("https://cdn.x/y.png");
  });
});

describe("audioFileExtension", () => {
  it("names recordings by what the browser actually produced", () => {
    expect(audioFileExtension("audio/webm;codecs=opus")).toBe("webm");
    expect(audioFileExtension("audio/ogg;codecs=opus")).toBe("ogg");
    expect(audioFileExtension("audio/mp4")).toBe("m4a");
  });
});
