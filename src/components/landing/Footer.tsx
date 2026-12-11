"use client";

import React, { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { landingService } from "@/services/landing.service";
import { parseApiError } from "@/utils/apiError";

const QUICK_LINKS = [
  { name: "الرئيسية", href: "/" },
  { name: "من نحن", href: "/about" },
  { name: "خدمات التطبيق", href: "/services" },
  { name: "التصاميم", href: "/designs" },
  { name: "الباقات والأسعار", href: "/pricing" },
  { name: "اتصل بنا", href: "/contact" },
] as const;

export const LandingFooter: React.FC = () => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    const loadingToast = toast.loading("جاري تسجيل بريدك...");
    try {
      await landingService.subscribeNewsletter({ email: email.trim() });
      toast.success("تم الاشتراك بنجاح! شكراً لك.", { id: loadingToast });
      setEmail("");
    } catch (error) {
      toast.error(parseApiError(error, "عذراً، حدث خطأ ما. حاول مرة أخرى.").message, {
        id: loadingToast,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#0f1f1e] text-white" dir="rtl">
      <div className="w-full px-4 sm:px-6 lg:px-10 pt-16 md:pt-20 pb-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5" data-aos="fade-up">
            <p className="text-2xl font-black">معزوم</p>
            <p className="mt-3 max-w-sm text-white/55 leading-relaxed">
              دعوات إلكترونية، تأكيد حضور عبر واتساب، ودخول بالـ QR — كل ما تحتاجه لمناسبة منظمة.
            </p>
            <form onSubmit={handleSubscribe} className="mt-7 flex max-w-sm items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 focus-within:border-white/25 transition-colors">
              <input
                type="email"
                placeholder="بريدك الإلكتروني"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-white placeholder:text-white/35 focus:outline-none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0f1f1e] hover:bg-emerald-200 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? "جاري..." : "اشترك"}
              </button>
            </form>
            <p className="mt-2 text-xs text-white/35">اشترك في النشرة البريدية لتصلك آخر التحديثات.</p>
          </div>

          <div className="md:col-span-3" data-aos="fade-up" data-aos-delay="80">
            <p className="text-sm font-bold text-white/40">روابط سريعة</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-white/70 hover:text-white transition-colors">
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4" data-aos="fade-up" data-aos-delay="160">
            <p className="text-sm font-bold text-white/40">تواصل معنا</p>
            <a href="https://wa.me/96597378181" target="_blank" rel="noreferrer" className="mt-4 block text-white/70 hover:text-white transition-colors" dir="ltr">
              +965 9737 8181
            </a>
            <a href="mailto:admin@mazoominvitations.com" className="mt-2 block text-white/70 hover:text-white transition-colors" dir="ltr">
              admin@mazoominvitations.com
            </a>
          </div>
        </div>

        <div className="mt-14 flex flex-col-reverse items-center justify-between gap-5 border-t border-white/10 pt-7 sm:flex-row">
          <p className="text-sm text-white/40">© {new Date().getFullYear()} معزوم للدعوات الإلكترونية</p>
          <div className="flex gap-2">
            <a href="https://www.facebook.com/Mazom.invitations" target="_blank" rel="noreferrer" aria-label="Facebook" className="w-10 h-10 rounded-xl border border-white/10 text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors">
              <FaFacebookF />
            </a>
            <a href="https://www.instagram.com/mazom.invitations" target="_blank" rel="noreferrer" aria-label="Instagram" className="w-10 h-10 rounded-xl border border-white/10 text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors">
              <FaInstagram />
            </a>
            <a href="https://wa.me/96597378181" target="_blank" rel="noreferrer" aria-label="WhatsApp" className="w-10 h-10 rounded-xl border border-white/10 text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors">
              <FaWhatsapp />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
