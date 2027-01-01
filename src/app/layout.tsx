import type { Metadata } from "next";
import { Almarai, Cairo, IBM_Plex_Sans_Arabic, Noto_Kufi_Arabic, Readex_Pro, Tajawal } from "next/font/google";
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

// The other dashboard typefaces (profile → نوع الخط). preload: false, so a browser only downloads the one the user picked
const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["300", "400", "500", "700", "800", "900"], variable: "--font-tajawal", display: "swap", preload: false });
const almarai = Almarai({ subsets: ["arabic", "latin"], weight: ["300", "400", "700", "800"], variable: "--font-almarai", display: "swap", preload: false });
const ibmPlex = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-ibm-plex", display: "swap", preload: false });
const notoKufi = Noto_Kufi_Arabic({ subsets: ["arabic", "latin"], variable: "--font-noto-kufi", display: "swap", preload: false });
const readex = Readex_Pro({ subsets: ["arabic", "latin"], variable: "--font-readex", display: "swap", preload: false });
const fontVariables = [cairo, tajawal, almarai, ibmPlex, notoKufi, readex].map((f) => f.variable).join(" ");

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
      className={`${fontVariables} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <RootProviders>{children}</RootProviders>
      </body>
    </html>
  );
}
