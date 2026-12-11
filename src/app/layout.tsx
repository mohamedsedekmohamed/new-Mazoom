import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { RootProviders } from "@/components/Providers";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "معزوم للدعوات الإلكترونية | Mazoom Invitations",
  description:
    "الحل الذكي لتنظيم المناسبات وإرسال الدعوات الإلكترونية وإدارة الحضور عبر QR Code",
  icons: {
    icon: "/icons.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${cairo.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <RootProviders>{children}</RootProviders>
      </body>
    </html>
  );
}
