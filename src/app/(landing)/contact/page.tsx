"use client";

import React, { useState } from "react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { Mail, MessageSquare, Phone, PhoneCall, Send, User } from "lucide-react";
import { landingService } from "@/services/landing.service";
import type { ContactFormPayload } from "@/types";
import { parseApiError } from "@/utils/apiError";

const INITIAL_FORM: ContactFormPayload = {
  first_name: "",
  last_name: "",
  mobile: "",
  email: "",
  message: "",
};

export default function ContactPage() {
  const [formData, setFormData] = useState<ContactFormPayload>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    const toastId = toast.loading("جاري إرسال رسالتك...");
    try {
      await landingService.submitContact(formData);
      toast.success("تم الإرسال بنجاح! ✨", { id: toastId });
      setFormData(INITIAL_FORM);
    } catch (error) {
      toast.error(parseApiError(error, "حدث خطأ، حاول ثانية").message, {
        id: toastId,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-16 md:py-24 px-4 relative overflow-hidden" dir="rtl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(55%_60%_at_50%_0%,rgba(82,113,107,0.14),transparent_70%)]" />
      <div className="relative z-10 w-full sm:px-2 lg:px-6">
        <div className="text-center mb-12">
          <p data-aos="fade-up" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-[#52716b]"><span className="w-1.5 h-1.5 rounded-full bg-[#52716b]" />تواصل معنا</p>
          <h1 data-aos="fade-up" className="text-4xl md:text-5xl font-black text-[#0f1f1e] mb-4">لنتواصل <span className="text-[#52716b]">معاً</span></h1>
          <p data-aos="fade-up" data-aos-delay="120" className="text-gray-500 text-lg">
            سواء كان لديك سؤال أو تريد فقط إلقاء التحية، نحن هنا من أجلك.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-6" data-aos="fade-left">
            <div className="bg-white p-6 rounded-[1.5rem] border border-black/[0.06] hover:border-black/15 transition-colors group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#52716b]/10 rounded-2xl flex items-center justify-center text-[#52716b] group-hover:bg-[#52716b] group-hover:text-white transition-colors">
                  <PhoneCall size={24} />
                </div>
                <div>
                  <h2 className="font-bold text-gray-800 text-sm uppercase">اتصل بنا</h2>
                  <p className="text-gray-600 text-right font-medium" dir="ltr">
                    +965 9737 8181
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-[1.5rem] border border-black/[0.06] hover:border-black/15 transition-colors group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Mail size={24} />
                </div>
                <div>
                  <h2 className="font-bold text-gray-800 text-sm uppercase">البريد الإلكتروني</h2>
                  <p className="text-gray-600 font-medium">admin@mazoominvitations.com</p>
                </div>
              </div>
            </div>
          </div>

          <div data-aos="fade-right" data-aos-delay="150" className="lg:col-span-8 bg-white p-7 md:p-10 rounded-[1.75rem] border border-black/[0.06]">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="relative">
                  <User className="absolute right-4 top-4 text-gray-400" size={20} />
                  <input
                    type="text"
                    name="first_name"
                    placeholder="الاسم الأول"
                    value={formData.first_name}
                    onChange={handleChange}
                    className="w-full pr-12 pl-4 py-4 bg-gray-50/70 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#52716b] outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <input
                    type="text"
                    name="last_name"
                    placeholder="الاسم الأخير"
                    value={formData.last_name}
                    onChange={handleChange}
                    className="w-full p-4 bg-gray-50/70 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#52716b] outline-none transition-all"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="relative">
                  <Phone className="absolute right-4 top-4 text-gray-400" size={20} />
                  <input
                    type="tel"
                    name="mobile"
                    placeholder="رقم الموبايل"
                    value={formData.mobile}
                    onChange={handleChange}
                    className="w-full pr-12 pl-4 py-4 bg-gray-50/70 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#52716b] outline-none transition-all"
                    required
                  />
                </div>
                <div className="relative">
                  <Mail className="absolute right-4 top-4 text-gray-400" size={20} />
                  <input
                    type="email"
                    name="email"
                    placeholder="البريد الإلكتروني"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pr-12 pl-4 py-4 bg-gray-50/70 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#52716b] outline-none transition-all"
                    required
                  />
                </div>
              </div>

              <div className="relative">
                <MessageSquare className="absolute right-4 top-4 text-gray-400" size={20} />
                <textarea
                  name="message"
                  placeholder="كيف يمكننا مساعدتك؟"
                  value={formData.message}
                  onChange={handleChange}
                  rows={5}
                  className="w-full pr-12 pl-4 py-4 bg-gray-50/70 border border-gray-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#52716b] outline-none transition-all"
                  required
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                disabled={loading}
                className="w-full py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all shadow-lg bg-[#0f1f1e] hover:bg-[#52716b] text-white disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? "جاري الإرسال..." : "إرسال الآن"}</span>
                {!loading && <Send size={20} className="rotate-180" />}
              </motion.button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
