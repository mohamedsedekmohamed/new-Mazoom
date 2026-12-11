import React from "react";

/**
 * Infinite horizontal strip. The row is rendered twice and slid by half its width, so it loops seamlessly.
 * Pauses on hover; with reduced motion it becomes a normal scrollable row.
 */
export const Marquee: React.FC<{
  children: React.ReactNode;
  /** seconds for one full loop */
  duration?: number;
  reverse?: boolean;
  className?: string;
}> = ({ children, duration = 40, reverse, className = "" }) => (
  <div dir="ltr" className={`group marquee-fade overflow-hidden motion-reduce:overflow-x-auto ${className}`}>
    <div
      className="flex w-max animate-marquee group-hover:[animation-play-state:paused]"
      style={{ ["--marquee-duration" as string]: `${duration}s`, animationDirection: reverse ? "reverse" : "normal" }}
    >
      <div dir="rtl" className="flex shrink-0 gap-5 pe-5">{children}</div>
      <div dir="rtl" className="flex shrink-0 gap-5 pe-5" aria-hidden>
        {children}
      </div>
    </div>
  </div>
);
