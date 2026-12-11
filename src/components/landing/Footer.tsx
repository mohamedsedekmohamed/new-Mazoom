"use client";

import React, { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { FaFacebookF, FaInstagram, FaPaperPlane, FaWhatsapp } from "react-icons/fa";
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
    <footer className="bg-[#1f3636] text-white pt-16 pb-8 px-4 mt-auto" dir="rtl">
      <div className="container mx-auto">
        <div className="flex flex-col items-center mb-16">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 text-center">
            اشترك في النشرة الإخبارية لدينا للحصول على آخر التحديثات
          </h2>

          <form
            onSubmit={handleSubscribe}
            className="flex flex-col md:flex-row gap-4 w-full max-w-2xl justify-center items-center"
          >
            <input
              type="email"
              placeholder="البريد الإلكتروني"
              className="w-full md:w-96 px-6 py-4 rounded-full bg-white text-gray-800 focus:outline-none ring-2 ring-transparent focus:ring-[#4e6b6b] transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              type="submit"
              disabled={submitting}
              className="bg-[#4e6b6b] hover:bg-[#5f8181] text-white px-10 py-4 rounded-full font-bold flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? "جاري الاشتراك..." : "اشترك الآن"}</span>
              <FaPaperPlane className="text-sm" />
            </motion.button>
          </form>
        </div>

        <hr className="border-gray-600 mb-8" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-8 text-center">
          <p className="order-2 md:order-1 font-bold">معزوم للدعوات الإلكترونية</p>

          <ul className="flex flex-wrap justify-center gap-6 text-sm text-gray-300 order-3 md:order-2">
            {QUICK_LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-white transition-colors">
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex gap-4 order-1 md:order-3">
            <a
              href="https://www.facebook.com/Mazom.invitations"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#4e6b6b] flex items-center justify-center transition-colors"
            >
              <FaFacebookF />
            </a>
            <a
              href="https://www.instagram.com/mazom.invitations"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#4e6b6b] flex items-center justify-center transition-colors"
            >
              <FaInstagram />
            </a>
            <a
              href="https://wa.me/96597378181"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#4e6b6b] flex items-center justify-center transition-colors"
            >
              <FaWhatsapp />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
