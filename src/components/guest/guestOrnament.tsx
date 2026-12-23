import React from "react";
import { cn } from "@/utils/helpers";

/** Shared look of the guest pages that open from a message link (event-details, voice_reply) */
export const GOLD = "#b08d57";
export const PAPER = "#f6f8f7";

/** Eight-point star (two squares) — the motif of Gulf wedding cards, drawn as a faint repeating pattern */
export const STAR_PATTERN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><g fill="none" stroke="${GOLD}" stroke-opacity=".22" stroke-width="1"><rect x="17" y="17" width="22" height="22"/><rect x="17" y="17" width="22" height="22" transform="rotate(45 28 28)"/></g></svg>`
)}")`;

export const bandStyle: React.CSSProperties = { backgroundImage: STAR_PATTERN, backgroundSize: "56px 56px" };

export const Ornament: React.FC<{ className?: string }> = ({ className }) => (
  <div aria-hidden className={cn("flex items-center justify-center gap-3", className)}>
    <span className="h-px w-16 bg-[#b08d57]/60" />
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill={GOLD}>
      <rect x="5" y="5" width="10" height="10" />
      <rect x="5" y="5" width="10" height="10" transform="rotate(45 10 10)" />
    </svg>
    <span className="h-px w-16 bg-[#b08d57]/60" />
  </div>
);

/** A link that points at nothing (404): say so plainly, no retry button */
export const GuestLinkNotFound: React.FC<{ message: string }> = ({ message }) => (
  <main dir="rtl" className="min-h-screen text-[#162d2c]" style={{ background: PAPER }}>
    <div className="bg-[#162d2c] px-6 py-14 text-center" style={bandStyle}>
      <Ornament />
    </div>
    <div className="mx-auto max-w-sm px-6 py-12 text-center">
      <h1 className="text-xl font-extrabold">الرابط غير صحيح</h1>
      <p className="mt-3 leading-relaxed text-[#52716b]">{message}</p>
    </div>
  </main>
);
