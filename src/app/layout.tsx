import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { RootProviders } from "@/components/Providers";
import { ENV } from "@/constants/env";
import { SHARE_IMAGE, SITE_DESCRIPTION, SITE_NAME } from "@/constants/seo";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(ENV.SITE_URL),
  title: {
    default: "معزوم للدعوات الإلكترونية | Mazoom Invitations",
    template: "%s | معزوم",
  },
  description: SITE_DESCRIPTION,
  applicationName: "معزوم",
  openGraph: {
    type: "website",
    locale: "ar_AR",
    siteName: SITE_NAME,
    title: "معزوم للدعوات الإلكترونية",
    description: SITE_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
  twitter: { card: "summary", title: "معزوم للدعوات الإلكترونية", description: SITE_DESCRIPTION },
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
