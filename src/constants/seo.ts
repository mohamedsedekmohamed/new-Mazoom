import type { Metadata } from "next";

export const SITE_NAME = "معزوم للدعوات الإلكترونية";
export const SITE_DESCRIPTION =
  "الحل الذكي لتنظيم المناسبات وإرسال الدعوات الإلكترونية عبر واتساب وإدارة الحضور عبر QR Code";
/** 640×640, used for link previews (WhatsApp, social) */
export const SHARE_IMAGE = { url: "/icons.jpeg", width: 640, height: 640, alt: SITE_NAME };

/** Public landing page: own title/description, canonical URL and link preview */
export function landingMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    // Next replaces (does not merge) the parent's openGraph, so the shared fields are repeated here
    openGraph: { type: "website", locale: "ar_AR", siteName: SITE_NAME, title: `${title} | معزوم`, description, url: path, images: [SHARE_IMAGE] },
  };
}

/** Private pages (dashboard, login) must never appear in search results */
export const PRIVATE_PAGE: Metadata["robots"] = { index: false, follow: false };

/**
 * Guest invitation pages carry guest names, so they are not indexed; the preview text is what
 * the guest sees when the link is shared on WhatsApp (generic: the page loads the event in the browser).
 */
export function guestMetadata(title: string, description: string): Metadata {
  return {
    // "absolute": the title already says معزوم, so skip the "| معزوم" template
    title: { absolute: title },
    description,
    robots: PRIVATE_PAGE,
    openGraph: { type: "website", locale: "ar_AR", siteName: SITE_NAME, title, description, images: [SHARE_IMAGE] },
  };
}
