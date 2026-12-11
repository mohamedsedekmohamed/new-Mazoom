"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import AOS from "aos";
import "aos/dist/aos.css";

/** One AOS instance for every landing page; re-scans the DOM after client-side navigation */
export const AosProvider: React.FC = () => {
  const pathname = usePathname();

  useEffect(() => {
    AOS.init({
      duration: 800,
      easing: "ease-out-cubic",
      once: true,
      offset: 60,
      disable: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => AOS.refreshHard(), 50);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return null;
};
