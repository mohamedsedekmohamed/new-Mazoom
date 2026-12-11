import React from "react";
import {
  BellRing,
  Cpu,
  Layout,
  Leaf,
  MousePointerClick,
  Palette,
  QrCode,
  Send,
  ShieldCheck,
  Wand2,
} from "lucide-react";

/** Static landing copy shared by the home page and the inner landing pages */

export const LANDING_FEATURES = [
  {
    id: 1,
    title: "تصميم مبتكر وسهل",
    desc: "واجهة بسيطة ومبتكرة تتيح لك إنشاء بطاقات دعوة إلكترونية بشكل فعّال وبسهولة.",
    icon: <Wand2 className="w-7 h-7" />,
    tint: "from-purple-500/20 text-purple-300",
  },
  {
    id: 2,
    title: "تجربة تفاعلية",
    desc: "استعراض ومشاركة البطاقات بشكل سلس وجذاب مع ضيوفك عبر واتساب.",
    icon: <MousePointerClick className="w-7 h-7" />,
    tint: "from-sky-500/20 text-sky-300",
  },
  {
    id: 3,
    title: "تنوع في القوالب",
    desc: "مجموعة واسعة من القوالب المصممة بعناية لتناسب جميع المناسبات.",
    icon: <Layout className="w-7 h-7" />,
    tint: "from-pink-500/20 text-pink-300",
  },
  {
    id: 4,
    title: "تقنيات متقدمة",
    desc: "أحدث التقنيات لضمان أمان البيانات واستقرار الأداء ودعم مختلف الأجهزة.",
    icon: <Cpu className="w-7 h-7" />,
    tint: "from-indigo-500/20 text-indigo-300",
  },
  {
    id: 5,
    title: "احترافية في الأداء",
    desc: "خدمة عالية الجودة مع فريق دعم فني متاح لمساعدتكم دائماً.",
    icon: <ShieldCheck className="w-7 h-7" />,
    tint: "from-emerald-500/20 text-emerald-300",
  },
  {
    id: 6,
    title: "استدامة وبيئة ودية",
    desc: "نشجع التحول إلى الدعوات الرقمية بدلاً من الورق لحماية البيئة.",
    icon: <Leaf className="w-7 h-7" />,
    tint: "from-lime-500/20 text-lime-300",
  },
] as const;

export const LANDING_STEPS = [
  { id: 1, title: "اختر التصميم", desc: "تصفح التصاميم واختر ما يناسب مناسبتك أو أرسل تصميمك الخاص.", icon: <Palette className="w-6 h-6" /> },
  { id: 2, title: "أرسل الدعوات", desc: "نرسل الدعوة لكل ضيف عبر واتساب مع رابط التأكيد والموقع.", icon: <Send className="w-6 h-6" /> },
  { id: 3, title: "تابع الردود", desc: "تقارير لحظية بالمؤكدين والمعتذرين مع رسائل التذكير والتهنئة.", icon: <BellRing className="w-6 h-6" /> },
  { id: 4, title: "استقبل بالـ QR", desc: "كل ضيف يصله كود دخول خاص، وفريقنا يمسحه عند البوابة.", icon: <QrCode className="w-6 h-6" /> },
] as const;

export const LANDING_STATS = [
  { value: "+10,000", label: "دعوة مؤكدة" },
  { value: "+500", label: "مناسبة ناجحة" },
  { value: "24/7", label: "دعم فني" },
] as const;

export const LANDING_TESTIMONIALS = [
  { name: "نوال المطيري", text: "أحببت كيف أمكنني تخصيص بطاقتي بسهولة. كانت الخيارات كثيرة والنتيجة مثالية، وأعجب ضيوفي بالدعوة كثيراً." },
  { name: "محمد العتيبي", text: "التجربة كانت رائعة وسهلة الاستخدام. إدارة الدعوات وتنظيم الضيوف أصبح أسهل بكثير بفضل معزوم." },
  { name: "سارة القحطاني", text: "خدمة ممتازة وتصميمات جميلة. وفرت علي الكثير من الوقت والجهد في تنظيم مناسبتي، أنصح به بشدة." },
  { name: "علي الشمري", text: "تجربة رائعة من البداية للنهاية، تصميمات أنيقة وسهلة التخصيص، ومشاركة الدعوات مع الضيوف سهلة جداً." },
  { name: "ريم الفهد", text: "خدمة عملاء ممتازة ودعم سريع عند الحاجة. التطبيق جعل تنظيم الحفل ممتعاً وسلساً للغاية." },
  { name: "فهد السالم", text: "أفضل طريقة لإرسال دعوات بشكل احترافي وسهل. أنصح جميع أصدقائي باستخدامه لكل مناسباتهم." },
] as const;

export const LANDING_OCCASIONS = ["حفلات الزفاف", "الخطوبة", "التخرج", "المواليد", "حفلات الشركات", "المؤتمرات", "أعياد الميلاد", "الافتتاحات", "العزائم", "الملكة"] as const;

/** Section title used across the landing pages */
export const SectionHeading: React.FC<{
  eyebrow: string;
  title: React.ReactNode;
  subtitle?: string;
  dark?: boolean;
  align?: "center" | "start";
}> = ({ eyebrow, title, subtitle, dark, align = "center" }) => (
  <div className={align === "center" ? "text-center max-w-2xl mx-auto mb-12 md:mb-16" : "max-w-2xl mb-12 md:mb-16"}>
    <p data-aos="fade-up" className={`inline-flex items-center gap-2 text-sm font-bold ${dark ? "text-emerald-300" : "text-[#52716b]"}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dark ? "bg-emerald-300" : "bg-[#52716b]"}`} />
      {eyebrow}
    </p>
    <h2
      data-aos="fade-up"
      data-aos-delay="60"
      className={`mt-3 text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.25] text-balance ${dark ? "text-white" : "text-[#0f1f1e]"}`}
    >
      {title}
    </h2>
    {subtitle && (
      <p data-aos="fade-up" data-aos-delay="120" className={`mt-4 text-base md:text-lg leading-relaxed ${dark ? "text-white/60" : "text-[#0f1f1e]/55"}`}>
        {subtitle}
      </p>
    )}
  </div>
);

/** Accent word inside a heading */
export const BrandText: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="text-[#52716b]">{children}</span>
);

/** Top intro block for inner landing pages (services, designs, pricing, about, contact) */
export const PageIntro: React.FC<{ eyebrow: string; title: React.ReactNode; subtitle?: string }> = ({ eyebrow, title, subtitle }) => (
  <section className="relative overflow-hidden pt-16 md:pt-24 pb-4">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(55%_60%_at_50%_0%,rgba(82,113,107,0.14),transparent_70%)]" />
    <div className="relative mx-auto max-w-3xl px-6 text-center">
      <p className="hero-in inline-flex items-center gap-2 text-sm font-bold text-[#52716b]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#52716b]" />
        {eyebrow}
      </p>
      <h1 style={{ animationDelay: "80ms" }} className="hero-in mt-4 text-4xl sm:text-5xl md:text-6xl font-black leading-[1.15] text-[#0f1f1e]">
        {title}
      </h1>
      {subtitle && (
        <p style={{ animationDelay: "160ms" }} className="hero-in mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#0f1f1e]/55">
          {subtitle}
        </p>
      )}
    </div>
  </section>
);
