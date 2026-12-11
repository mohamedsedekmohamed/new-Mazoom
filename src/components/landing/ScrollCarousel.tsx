"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ScrollCarouselProps {
  children: React.ReactNode[];
  /** width of each card per breakpoint, e.g. "w-[85%] sm:w-[48%] lg:w-[31.5%]" */
  itemClassName?: string;
  /** auto-advance every N ms (paused on hover / touch / focus and for reduced motion) */
  autoPlayMs?: number;
  ariaLabel: string;
  dark?: boolean;
}

/**
 * Horizontal card rail: native scroll + snap (swipe / trackpad / drag), arrow buttons, progress bar.
 * RTL-aware: "next" moves toward the end of the reading direction.
 */
export const ScrollCarousel: React.FC<ScrollCarouselProps> = ({
  children,
  itemClassName = "w-[85%] sm:w-[48%] lg:w-[31.5%]",
  autoPlayMs,
  ariaLabel,
  dark,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const pausedRef = useRef(false);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const isRtl = () => (trackRef.current ? getComputedStyle(trackRef.current).direction === "rtl" : true);

  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft); // RTL scrollLeft is negative
    setCanPrev(pos > 4);
    setCanNext(pos < max - 4);
    setProgress(max > 0 ? pos / max : 1);
  }, []);

  useEffect(() => {
    measure();
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, children.length]);

  const go = useCallback((dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const step = first ? first.offsetWidth + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step * (isRtl() ? -1 : 1), behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!autoPlayMs || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const el = trackRef.current;
      if (!el || pausedRef.current) return;
      const atEnd = Math.abs(el.scrollLeft) >= el.scrollWidth - el.clientWidth - 4;
      if (atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
      else go(1);
    }, autoPlayMs);
    return () => window.clearInterval(id);
  }, [autoPlayMs, go]);

  const arrow = dark
    ? "bg-white/10 text-white border-white/20 hover:bg-white hover:text-[#162d2c]"
    : "bg-white text-[#0f1f1e] border-black/[0.08] hover:bg-[#0f1f1e] hover:text-white hover:border-[#0f1f1e]";

  return (
    <div
      className="relative"
      onMouseEnter={() => (pausedRef.current = true)}
      onMouseLeave={() => (pausedRef.current = false)}
      onFocusCapture={() => (pausedRef.current = true)}
      onBlurCapture={() => (pausedRef.current = false)}
    >
      <div
        ref={trackRef}
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        onScroll={measure}
        onTouchStart={() => (pausedRef.current = true)}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") return;
          drag.current = { x: e.clientX, left: trackRef.current!.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 5) d.moved = true;
          if (d.moved) {
            trackRef.current!.style.scrollSnapType = "none";
            trackRef.current!.scrollLeft = d.left - dx;
          }
        }}
        onPointerUp={() => {
          if (trackRef.current) trackRef.current.style.scrollSnapType = "";
          window.setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => {
          if (trackRef.current) trackRef.current.style.scrollSnapType = "";
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className="no-scrollbar flex gap-5 overflow-x-auto overflow-y-hidden overscroll-x-contain snap-x snap-mandatory scroll-smooth pb-10 pt-4 -mb-4 px-1 outline-none focus-visible:ring-2 focus-visible:ring-[#52716b]/40 rounded-3xl select-none"
      >
        {React.Children.map(children, (child) => (
          <div className={`shrink-0 snap-start ${itemClassName}`}>{child}</div>
        ))}
      </div>

      {(canPrev || canNext) && (
        <div className="mt-4 flex items-center gap-4">
          <div className={dark ? "h-[3px] flex-1 rounded-full bg-white/10 overflow-hidden" : "h-[3px] flex-1 rounded-full bg-black/[0.06] overflow-hidden"}>
            <div
              className={dark ? "h-full rounded-full bg-white transition-[width] duration-300" : "h-full rounded-full bg-[#0f1f1e] transition-[width] duration-300"}
              style={{ width: `${Math.max(8, progress * 100)}%` }}
            />
          </div>
          <div className="flex gap-2">
            <button type="button" aria-label="السابق" disabled={!canPrev} onClick={() => go(-1)} className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${arrow}`}>
              <ChevronRight className="w-5 h-5" />
            </button>
            <button type="button" aria-label="التالي" disabled={!canNext} onClick={() => go(1)} className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${arrow}`}>
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
