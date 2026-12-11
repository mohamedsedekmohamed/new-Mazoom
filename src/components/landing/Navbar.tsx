"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowLeft, Menu, X } from "lucide-react";

const NAV_LINKS = [
  { name: "الرئيسية", href: "/" },
  { name: "من نحن", href: "/about" },
  { name: "خدمات التطبيق", href: "/services" },
  { name: "التصاميم", href: "/designs" },
  { name: "الباقات والأسعار", href: "/pricing" },
  { name: "اتصل بنا", href: "/contact" },
] as const;

/** Floating glass bar; tightens with a soft shadow once the page scrolls */
export const LandingNavbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header dir="rtl" className="sticky top-0 z-50 px-3 sm:px-6 lg:px-10 pt-3">
      <nav
        className={`w-full rounded-2xl border transition-all duration-300 ${
          scrolled || isOpen
            ? "bg-white/80 backdrop-blur-xl border-black/[0.06] shadow-[0_8px_30px_-12px_rgba(15,31,30,0.18)]"
            : "bg-white/60 backdrop-blur-md border-transparent"
        }`}
      >
        <div className="flex items-center justify-between h-16 ps-4 pe-2">
          <Link href="/" className="shrink-0">
            <Image src="/assets/logo.webp" alt="Mazoom Logo" width={110} height={44} className="h-9 w-auto object-contain" priority />
          </Link>

          <ul className="hidden lg:flex items-center gap-1 text-[15px] font-semibold">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`px-3.5 py-2 rounded-xl transition-colors ${
                      active ? "text-[#0f1f1e] bg-black/[0.05]" : "text-[#0f1f1e]/60 hover:text-[#0f1f1e] hover:bg-black/[0.03]"
                    }`}
                  >
                    {link.name}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-1">
            <Link
              href="/contact"
              className="hidden sm:inline-flex items-center gap-2 bg-[#0f1f1e] hover:bg-[#52716b] text-white ps-5 pe-4 py-2.5 rounded-xl font-bold text-sm transition-colors"
            >
              ابدأ الآن <ArrowLeft className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setIsOpen((v) => !v)}
              className="lg:hidden p-2.5 rounded-xl text-[#0f1f1e] hover:bg-black/[0.04] cursor-pointer"
              aria-label="القائمة"
              aria-expanded={isOpen}
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        <div className={`lg:hidden grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
          <div className="overflow-hidden">
            <div className="px-2 pb-3 pt-1 space-y-1 border-t border-black/[0.05]">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className={`block px-4 py-3 rounded-xl font-semibold ${
                    pathname === link.href ? "bg-black/[0.05] text-[#0f1f1e]" : "text-[#0f1f1e]/70 hover:bg-black/[0.03]"
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              <Link
                href="/contact"
                onClick={() => setIsOpen(false)}
                className="sm:hidden mt-2 flex items-center justify-center gap-2 bg-[#0f1f1e] text-white py-3 rounded-xl font-bold"
              >
                ابدأ الآن <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};
