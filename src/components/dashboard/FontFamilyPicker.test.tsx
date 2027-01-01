import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FONT_FAMILY_MAP, ThemeProvider } from "@/context/ThemeContext";
import { FontFamilyPicker } from "@/components/dashboard/FontFamilyPicker";

const renderPicker = () =>
  render(
    <ThemeProvider>
      <FontFamilyPicker label="نوع الخط" />
    </ThemeProvider>
  );

beforeEach(() => {
  localStorage.clear();
  document.documentElement.style.removeProperty("--font-app");
});
afterEach(cleanup);

describe("dashboard typeface", () => {
  it("defaults to Cairo and offers six typefaces, each previewed in its own font", async () => {
    renderPicker();
    const options = screen.getAllByRole("radio");
    expect(options.map((o) => o.getAttribute("aria-label"))).toEqual(["Cairo", "Tajawal", "Almarai", "IBM Plex", "Noto Kufi", "Readex Pro"]);
    expect(screen.getByRole("radio", { name: "Cairo" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Tajawal" }).style.getPropertyValue("--font-app")).toBe(FONT_FAMILY_MAP.tajawal.css);
    await waitFor(() => expect(document.documentElement.style.getPropertyValue("--font-app")).toBe(FONT_FAMILY_MAP.cairo.css));
  });

  it("applies the pick to the whole page and remembers it", async () => {
    renderPicker();
    fireEvent.click(screen.getByRole("radio", { name: "Almarai" }));
    await waitFor(() => expect(document.documentElement.style.getPropertyValue("--font-app")).toBe(FONT_FAMILY_MAP.almarai.css));
    expect(localStorage.getItem("fontFamily")).toBe("almarai");
    expect(screen.getByRole("radio", { name: "Almarai" }).getAttribute("aria-checked")).toBe("true");
    cleanup();

    renderPicker();
    expect(screen.getByRole("radio", { name: "Almarai" }).getAttribute("aria-checked")).toBe("true");
  });

  it("ignores an unknown saved value", () => {
    localStorage.setItem("fontFamily", "comic-sans");
    renderPicker();
    expect(screen.getByRole("radio", { name: "Cairo" }).getAttribute("aria-checked")).toBe("true");
  });
});
