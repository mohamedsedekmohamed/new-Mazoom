"use client";

import Image from "next/image";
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
  return (
    <section id="about" className="py-16 md:py-24" dir="rtl">
      <div className="w-full px-4 sm:px-6 lg:px-10">
        <div className="text-center mb-20" data-aos="fade-up">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#0f1f1e] mb-3">
            من نحن
            
          </h1>
          <p className="mt-5 text-lg md:text-xl text-[#0f1f1e]/55 leading-relaxed max-w-3xl mx-auto">
            تطبيق معزوم الكويت لإدارة وتنفيذ الدعوات الإلكترونية
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-28">
          <div data-aos="fade-left">
            <h2 className="text-2xl font-black text-[#0f1f1e] mb-6 flex items-center gap-3">
              <FaUsers className="text-xl" />
              من نكون
            </h2>
            <p className="text-lg text-[#0f1f1e]/65 leading-relaxed mb-8">
              تطبيقنا هو منصة رائدة تقدم تجربة فريدة لخلق بطاقات دعوة إلكترونية رقمية،
              مصممة خصيصاً للمناسبات والحفلات. يتيح للمستخدمين إضافة لمسات شخصية
              وإبداعية إلى دعواتهم، مما يجعل كل حدث فريداً ولا يُنسى.
            </p>
            <ul className="space-y-6">
              {APP_FEATURES.map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-black/[0.06] hover:border-black/15 transition-colors"
                >
                  <div className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#e9efed] text-[#52716b] shrink-0">
                    <item.icon className="text-lg" />
                  </div>
                  <p className="text-[15px] text-[#0f1f1e]/70 flex-1 leading-relaxed">{item.text}</p>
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
            className="bg-white p-8 md:p-10 rounded-[1.75rem] border border-black/[0.06] relative overflow-hidden group"
            data-aos="fade-up"
          >
            
            <h3 className="text-2xl font-black text-[#0f1f1e] mb-5 flex items-center gap-3 relative z-10">
              <FaBullseye className="text-xl" />
              رؤيتنا
            </h3>
            <p className="text-lg text-[#0f1f1e]/65 leading-relaxed z-10 relative">
              تهدف رؤيتنا إلى تحويل تجارب المناسبات والحفلات إلى لحظات لا تُنسى، من خلال
              تقديم تجربة فريدة ومبتكرة للمستخدمين عبر بطاقات الدعوة الإلكترونية.
            </p>
            <div className="flex justify-end mt-10 relative z-10">
              <Image src="/assets/about.webp" alt="Vision" width={112} height={112} />
            </div>
          </div>

          <div
            className="bg-white p-8 md:p-10 rounded-[1.75rem] border border-black/[0.06] relative overflow-hidden group"
            data-aos="fade-up"
            data-aos-delay="200"
          >
            
            <h3 className="text-2xl font-black text-[#0f1f1e] mb-5 flex items-center gap-3 relative z-10">
              <FaHandshake className="text-xl" />
              مهمتنا
            </h3>
            <p className="text-lg text-[#0f1f1e]/65 leading-relaxed z-10 relative">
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
            <h3 className="text-3xl md:text-4xl font-black text-[#0f1f1e]">أهدافنا</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {APP_GOALS.map((item, index) => (
              <div
                key={index}
                className="bg-white p-7 rounded-[1.75rem] border border-black/[0.06] text-center hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-24px_rgba(15,31,30,0.3)] transition-all group"
              >
                <div className="w-12 h-12 flex items-center justify-center rounded-2xl bg-[#0f1f1e] text-white mx-auto mb-5 group-hover:bg-[#52716b] transition-colors">
                  <item.icon className="text-xl" />
                </div>
                <h4 className="text-lg font-black text-[#0f1f1e] mb-2">{item.title}</h4>
                <p className="text-[15px] text-[#0f1f1e]/55 leading-relaxed">{item.desc}</p>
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
