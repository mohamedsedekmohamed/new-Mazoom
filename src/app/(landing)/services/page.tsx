"use client";

import { motion } from "framer-motion";
import { Cpu, Layout, Leaf, MousePointerClick, ShieldCheck, Wand2 } from "lucide-react";

const SERVICES_DATA = [
  {
    id: 1,
    title: "تصميم مبتكر وسهل",
    desc: "يوفر التطبيق واجهة بسيطة ومبتكرة تتيح للمستخدمين إنشاء بطاقات دعوة إلكترونية بشكل فعّال وبسهولة.",
    icon: <Wand2 className="w-8 h-8 text-purple-400" />,
    glowColor: "from-purple-500/20",
  },
  {
    id: 2,
    title: "تجربة تفاعلية",
    desc: "يقدم التطبيق تجربة تفاعلية تتيح للمستخدمين استعراض ومشاركة بطاقاتهم بشكل سلس وجذاب.",
    icon: <MousePointerClick className="w-8 h-8 text-blue-400" />,
    glowColor: "from-blue-500/20",
  },
  {
    id: 3,
    title: "تنوع في القوالب",
    desc: "يتيح التطبيق الوصول إلى مجموعة واسعة من القوالب المصممة بعناية لتناسب جميع المناسبات.",
    icon: <Layout className="w-8 h-8 text-pink-400" />,
    glowColor: "from-pink-500/20",
  },
  {
    id: 4,
    title: "تقنيات متقدمة",
    desc: "يعتمد التطبيق على أحدث التقنيات لضمان أمان البيانات واستقرار الأداء ودعم مختلف الأجهزة.",
    icon: <Cpu className="w-8 h-8 text-indigo-400" />,
    glowColor: "from-indigo-500/20",
  },
  {
    id: 5,
    title: "احترافية في الأداء",
    desc: "نحن ملتزمون بتقديم خدمة عالية الجودة، مع فريق دعم فني متاح لمساعدتكم دائماً.",
    icon: <ShieldCheck className="w-8 h-8 text-emerald-400" />,
    glowColor: "from-emerald-500/20",
  },
  {
    id: 6,
    title: "استدامة وبيئة ودية",
    desc: "نسعى لتعزيز الوعي بالبيئة من خلال تشجيع المستخدمين على التحول إلى الدعوات الرقمية.",
    icon: <Leaf className="w-8 h-8 text-green-400" />,
    glowColor: "from-green-500/20",
  },
];

export default function ServicesPage() {
  return (
    <section
      className="relative py-24 min-h-screen bg-[#162d2c] overflow-hidden text-white flex items-center"
      dir="rtl"
    >
      <div
        className="absolute inset-0 opacity-[0.15] pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#ffffff 0.5px, transparent 0.5px)",
          backgroundSize: "30px 30px",
        }}
      />

      <div className="container mx-auto px-6 lg:px-12 relative z-10">
        <div className="text-center mb-20">
          <span className="inline-block mb-4 px-4 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-semibold tracking-widest text-blue-400 uppercase">
            المستقبل رقمي
          </span>
          <h1 className="text-4xl md:text-6xl font-black mb-6 tracking-tight">
            مميزات ذكية لعملائنا
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-relaxed">
            تجربة رقمية فريدة تدمج بين سهولة الاستخدام وقوة التكنولوجيا في مكان واحد.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {SERVICES_DATA.map((service, index) => (
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
              whileHover={{ y: -8 }}
              className="group relative p-8 rounded-[2rem] bg-white/[0.03] border border-white/[0.08] backdrop-blur-2xl hover:bg-white/[0.06] hover:border-white/20 transition-all duration-300"
            >
              <div
                className={`absolute -inset-px bg-gradient-to-br ${service.glowColor} to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-[2rem] -z-10`}
              />

              <div className="relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-white/10 to-transparent flex items-center justify-center mb-8 border border-white/10 group-hover:scale-110 transition-transform duration-300 shadow-xl">
                  {service.icon}
                </div>
                <h2 className="text-2xl font-bold mb-4 text-white/95">{service.title}</h2>
                <p className="text-gray-400 leading-relaxed group-hover:text-gray-300 transition-colors">
                  {service.desc}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
