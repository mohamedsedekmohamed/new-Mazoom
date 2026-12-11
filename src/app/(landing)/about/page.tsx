"use client";

import { useEffect } from "react";
import Image from "next/image";
import AOS from "aos";
import "aos/dist/aos.css";
import {
  FaBullseye,
  FaChartLine,
  FaGem,
  FaHandshake,
  FaPalette,
  FaQrcode,
  FaSearch,
  FaUsers,
} from "react-icons/fa";

const APP_FEATURES = [
  {
    icon: FaQrcode,
    text: "تمرير بطاقة كل ضيف عبر (QR) خاص بها من خلال تطبيق معزوم الكويت عبر مشرفين متخصصين",
  },
  {
    icon: FaGem,
    text: "سهولة توزيع البطاقات وتوفير الجهد والوقت مع الاستغناء التام عن البطاقات التقليدية",
  },
  {
    icon: FaPalette,
    text: "بطاقات دعوات إلكترونية بتصاميم جديدة عالية الجودة وبلمسات شخصية وإبداعية",
  },
  {
    icon: FaSearch,
    text: "إمكانية نقل أجواء الحدث من خلال تصاميم مبتكرة وتقنيات متقدمة",
  },
];

const APP_GOALS = [
  {
    icon: FaUsers,
    title: "تجربة مستخدم مميزة",
    desc: "واجهة سهلة الاستخدام ومحتوى ملهم لإنشاء بطاقات دعوة فريدة.",
  },
  {
    icon: FaChartLine,
    title: "ابتكار وتطوير مستمر",
    desc: "البقاء على اطلاع على أحدث التقنيات والاتجاهات لضمان تقديم خدمة متطورة.",
  },
  {
    icon: FaHandshake,
    title: "رضا العملاء",
    desc: "ملتزمون بتلبية توقعاتكم من خلال تقديم خدمة عملاء استثنائية.",
  },
  {
    icon: FaBullseye,
    title: "تأثير اجتماعي",
    desc: "تعزيز التواصل الاجتماعي والتفاعل بين الأفراد والمجتمعات وتسهيل الاحتفال.",
  },
];

export default function AboutPage() {
  useEffect(() => {
    AOS.init({ duration: 900, once: true, easing: "ease-out-back" });
  }, []);

  return (
    <section id="about" className="py-24 bg-gray-50/50" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-20" data-aos="fade-up">
          <h1 className="text-4xl md:text-5xl font-extrabold text-[#1d2327] mb-3 relative inline-block">
            من نحن
            <span className="absolute -bottom-2 right-0 w-24 h-1.5 bg-[#52716b] rounded-full" />
          </h1>
          <p className="mt-5 text-xl text-gray-700 font-medium max-w-3xl mx-auto">
            تطبيق معزوم الكويت لإدارة وتنفيذ الدعوات الإلكترونية
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-28">
          <div data-aos="fade-left">
            <h2 className="text-2xl font-bold text-[#52716b] mb-8 flex items-center gap-3">
              <FaUsers className="text-xl" />
              من نكون
            </h2>
            <p className="text-lg text-gray-800 leading-relaxed mb-10">
              تطبيقنا هو منصة رائدة تقدم تجربة فريدة لخلق بطاقات دعوة إلكترونية رقمية،
              مصممة خصيصاً للمناسبات والحفلات. يتيح للمستخدمين إضافة لمسات شخصية
              وإبداعية إلى دعواتهم، مما يجعل كل حدث فريداً ولا يُنسى.
            </p>
            <ul className="space-y-6">
              {APP_FEATURES.map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-5 p-5 rounded-xl bg-white shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
                >
                  <div className="w-14 h-14 flex items-center justify-center rounded-full bg-[#f0f4f3] text-[#52716b] shrink-0 mt-1">
                    <item.icon className="text-2xl" />
                  </div>
                  <p className="text-base text-gray-700 flex-1 leading-relaxed">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex justify-center" data-aos="fade-right">
            <Image
              src="/assets/about.webp"
              alt="معزوم الكويت QR"
              width={450}
              height={450}
              className="w-full max-w-md h-auto"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-stretch mb-28">
          <div
            className="bg-white p-10 md:p-12 rounded-3xl shadow-lg border border-gray-100 relative overflow-hidden group"
            data-aos="fade-up"
          >
            <div className="absolute -top-10 -left-10 w-44 h-44 bg-[#f0f4f3] rounded-full opacity-50 group-hover:scale-110 transition-transform" />
            <h3 className="text-2xl font-bold text-[#52716b] mb-8 flex items-center gap-3 relative z-10">
              <FaBullseye className="text-xl" />
              رؤيتنا
            </h3>
            <p className="text-lg text-gray-800 leading-relaxed z-10 relative">
              تهدف رؤيتنا إلى تحويل تجارب المناسبات والحفلات إلى لحظات لا تُنسى، من خلال
              تقديم تجربة فريدة ومبتكرة للمستخدمين عبر بطاقات الدعوة الإلكترونية.
            </p>
            <div className="flex justify-end mt-10 relative z-10">
              <Image src="/assets/about.webp" alt="Vision" width={112} height={112} />
            </div>
          </div>

          <div
            className="bg-white p-10 md:p-12 rounded-3xl shadow-lg border border-gray-100 relative overflow-hidden group"
            data-aos="fade-up"
            data-aos-delay="200"
          >
            <div className="absolute -top-10 -left-10 w-44 h-44 bg-[#f0f4f3] rounded-full opacity-50 group-hover:scale-110 transition-transform" />
            <h3 className="text-2xl font-bold text-[#52716b] mb-8 flex items-center gap-3 relative z-10">
              <FaHandshake className="text-xl" />
              مهمتنا
            </h3>
            <p className="text-lg text-gray-800 leading-relaxed z-10 relative">
              تتمثل مهمتنا في تقديم منصة سهلة الاستخدام ومبتكرة لإنشاء بطاقات دعوة
              إلكترونية فريدة وشخصية وتحقيق تواصل فعّال وأنيق بين المستخدمين وضيوفهم.
            </p>
            <div className="flex justify-end mt-10 relative z-10">
              <Image src="/assets/about.webp" alt="Mission" width={112} height={112} />
            </div>
          </div>
        </div>

        <div data-aos="fade-up">
          <div className="text-center mb-16">
            <h3 className="text-3xl font-bold text-[#1d2327] inline-block relative">أهدافنا</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {APP_GOALS.map((item, index) => (
              <div
                key={index}
                className="bg-white p-8 rounded-2xl shadow-md border border-gray-100 text-center hover:border-[#52716b] transition-colors group"
              >
                <div className="w-16 h-16 flex items-center justify-center rounded-2xl bg-[#52716b] text-white mx-auto mb-6 group-hover:scale-110 transition-transform">
                  <item.icon className="text-3xl" />
                </div>
                <h4 className="text-xl font-semibold text-[#1d2327] mb-3">{item.title}</h4>
                <p className="text-base text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-center mt-20" data-aos="fade-up">
            <Image
              src="/assets/unnamed.webp"
              alt="Goals Success"
              width={1100}
              height={480}
              className="w-full h-auto rounded-2xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
