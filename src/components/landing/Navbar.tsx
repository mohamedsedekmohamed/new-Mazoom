"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { name: "الرئيسية", href: "/" },
  { name: "من نحن", href: "/about" },
  { name: "خدمات التطبيق", href: "/services" },
  { name: "التصاميم", href: "/designs" },
  { name: "الباقات والأسعار", href: "/pricing" },
  { name: "اتصل بنا", href: "/contact" },
] as const;

export const LandingNavbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  return (
    <nav
      dir="rtl"
      className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm transition-all duration-300"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <div className="shrink-0 flex items-center">
            <Link href="/">
              <Image
                src="/assets/logo.webp"
                alt="Mazoom Logo"
                width={120}
                height={48}
                className="h-10 md:h-12 w-auto cursor-pointer object-contain"
                priority
              />
            </Link>
          </div>

          <div className="hidden lg:flex items-center">
            <ul className="flex items-center text-[#1d2327] gap-6 font-semibold text-base">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`relative group transition-colors py-2 ${isActive
                          ? "text-[#52716b]"
                          : "text-[#1d2327] hover:text-[#52716b]"
                        }`}
                    >
                      {link.name}
                      <span
                        className={`absolute -bottom-1 right-0 h-0.5 bg-[#52716b] transition-all duration-300 ${isActive ? "w-full" : "w-0 group-hover:w-full"
                          }`}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex items-center gap-3">
            {/* <Link
              href="/login"
              className="hidden sm:inline-flex text-sm font-semibold text-[#52716b] hover:text-[#3f5752] px-3 py-2 transition-colors"
            >
              تسجيل الدخول
            </Link> */}
            <Link
              href="/contact"
              className="hidden sm:block bg-[#52716b] hover:bg-[#3f5752] text-white px-6 py-2.5 rounded-full font-bold text-sm transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              ابدأ الآن
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="lg:hidden text-gray-600 hover:text-[#52716b] focus:outline-none p-2 cursor-pointer"
              aria-label="Toggle Menu"
            >
              {isOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={`lg:hidden transition-all duration-300 overflow-hidden ${isOpen ? "max-h-[420px] opacity-100" : "max-h-0 opacity-0"
          }`}
      >
        <div className="px-4 pt-2 pb-6 bg-white border-t border-gray-100 shadow-inner space-y-1">
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`block px-3 py-3 rounded-md text-base font-medium transition-colors ${isActive
                    ? "text-[#52716b] bg-gray-50"
                    : "text-gray-700 hover:text-[#52716b] hover:bg-gray-50"
                  }`}
              >
                {link.name}
              </Link>
            );
          })}
          {/* <Link
            href="/login"
            onClick={() => setIsOpen(false)}
            className="block px-3 py-3 rounded-md text-base font-semibold text-[#52716b] hover:bg-gray-50"
          >
            تسجيل الدخول
          </Link> */}
        </div>
      </div>
    </nav>
  );
};
