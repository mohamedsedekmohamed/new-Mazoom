import type { AppLocale, UserRole } from "@/types";

export interface DashboardNavItem {
  id: string;
  href: string;
  label: Record<AppLocale, string>;
  keywords: string[];
  roles: UserRole[];
  requiresNegotiation?: boolean;
  group: "core" | "events" | "people" | "catalog" | "config";
}

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    id: "overview",
    href: "/dashboard",
    label: { ar: "لوحة الإحصائيات", en: "Dashboard Overview" },
    keywords: ["رئيسية", "احصائيات", "dashboard", "home", "overview"],
    roles: ["admin", "employee", "scan_employee"],
    group: "core",
  },
  {
    id: "all-events",
    href: "/dashboard/all-event",
    label: { ar: "مناسباتي", en: "My Events" },
    keywords: ["مناسبات", "جميع المناسبات", "دعوات", "events", "all"],
    roles: ["admin", "employee", "scan_employee"],
    group: "events",
  },
  {
    id: "private-invitations",
    href: "/dashboard/privateinvitations",
    label: { ar: "دعـوات Link", en: "Link Invitations" },
    keywords: ["لينك", "link", "خاصة", "دعوات", "private", "custom"],
    roles: ["admin", "employee", "scan_employee"],
    group: "events",
  },
  {
    id: "managers",
    href: "/dashboard/manager",
    label: { ar: "المديرين", en: "Managers" },
    keywords: ["مدير", "ادمن", "managers", "admin"],
    roles: ["admin"],
    group: "people",
  },
  {
    id: "users",
    href: "/dashboard/users",
    label: { ar: "العملاء", en: "Clients" },
    keywords: ["مستخدمين", "عملاء", "users", "clients"],
    roles: ["admin", "employee"],
    group: "people",
  },
  {
    id: "assistants",
    href: "/dashboard/assistant",
    label: { ar: "موظفين الشركة", en: "Company Staff" },
    keywords: ["موظفين الشركة", "مساعدين", "موظفين", "assistants", "staff", "company"],
    roles: ["admin", "employee"],
    group: "people",
  },
  {
    id: "attendance-employee",
    href: "/dashboard/attendanceemployee",
    label: { ar: "تسجيل حضوري", en: "My Attendance" },
    keywords: ["حضور", "انصراف", "كاميرا", "attendance", "checkin"],
    roles: ["employee", "scan_employee"],
    group: "people",
  },
  {
    id: "attendance",
    href: "/dashboard/attendance",
    label: { ar: "جداول الحضور", en: "Attendance Shifts" },
    keywords: ["حضور", "attendance", "shifts"],
    roles: ["admin"],
    group: "people",
  },
  {
    id: "attendance-data",
    href: "/dashboard/dataattendancea",
    label: { ar: "سجلات الحضور", en: "Attendance Logs" },
    keywords: ["سجلات", "حضور", "attendance", "logs"],
    roles: ["admin"],
    group: "people",
  },
  {
    id: "packages",
    href: "/dashboard/packages",
    label: { ar: "الباقات", en: "Packages" },
    keywords: ["باقات", "packages"],
    roles: ["admin"], // hidden from employees
    group: "catalog",
  },
  {
    id: "pricing",
    href: "/dashboard/pricing",
    label: { ar: "خطط الأسعار", en: "Pricing Plans" },
    keywords: ["اسعار", "خطط", "pricing"],
    roles: ["admin"], // hidden from employees
    group: "catalog",
  },
  {
    id: "negotiations",
    href: "/dashboard/negotation",
    label: { ar: "المفاوضات", en: "Negotiations" },
    keywords: ["مفاوضات", "negotiations"],
    roles: ["admin", "employee"],
    requiresNegotiation: true,
    group: "catalog",
  },
  {
    id: "negotiation-history",
    href: "/dashboard/history-negotation",
    label: { ar: "سجل المفاوضات", en: "Negotiation History" },
    keywords: ["سجل", "مفاوضات", "history"],
    roles: ["admin", "employee"],
    requiresNegotiation: true,
    group: "catalog",
  },
  {
    id: "reservations",
    href: "/dashboard/reservation",
    label: { ar: "الحجوزات", en: "Reservations" },
    keywords: ["حجوزات", "reservations"],
    // employees too (needs the backend to allow them on the reservation APIs)
    roles: ["admin", "employee"],
    group: "catalog",
  },
  {
    id: "app-designs",
    href: "/dashboard/desginsapp",
    label: { ar: "تصاميم التطبيق", en: "App Designs" },
    keywords: ["تصاميم", "تطبيق", "designs", "app"],
    roles: ["admin"],
    group: "catalog",
  },
  {
    id: "web-designs",
    href: "/dashboard/desginsweb",
    label: { ar: "تصاميم الويب", en: "Web Designs" },
    keywords: ["تصاميم", "ويب", "designs", "web"],
    roles: ["admin"],
    group: "catalog",
  },
  {
    id: "countries",
    href: "/dashboard/countries-event",
    label: { ar: "الدول", en: "Countries" },
    keywords: ["دول", "countries"],
    roles: ["admin"], // hidden from employees
    group: "config",
  },
  {
    id: "currencies",
    href: "/dashboard/currency",
    label: { ar: "العملات", en: "Currencies" },
    keywords: ["عملات", "currency"],
    roles: ["admin"],
    group: "config",
  },
  {
    id: "phone-settings",
    href: "/dashboard/phone-setting",
    label: { ar: "إعدادات الهواتف", en: "Phone Settings" },
    keywords: ["هواتف", "واتساب", "phone", "whatsapp"],
    roles: ["admin"], // hidden from employees
    group: "config",
  },
  {
    id: "payment-methods",
    href: "/dashboard/payment-method",
    label: { ar: "طرق الدفع", en: "Payment Methods" },
    keywords: ["دفع", "payment"],
    roles: ["admin"], // hidden from employees
    group: "config",
  },
  {
    id: "whatsapp-web",
    href: "/dashboard/whatsapp-web",
    label: { ar: "واتساب ويب", en: "WhatsApp Web" },
    keywords: ["واتساب", "ويب", "qr", "whatsapp", "web", "محادثات"],
    // employees too (needs the backend to allow them on /admin/wa_web/*)
    roles: ["admin", "employee"],
    group: "config",
  },
  {
    id: "wallet-charges",
    href: "/dashboard/wallet-charges",
    label: { ar: "شحن المحفظة", en: "Wallet Charges" },
    keywords: ["محفظة", "شحن", "رصيد", "wallet", "charge", "balance"],
    roles: ["admin"], // hidden from employees
    group: "config",
  },
  {
    id: "point-settings",
    href: "/dashboard/point",
    label: { ar: "النقاط", en: "Points" },
    keywords: ["نقاط", "مكافأة", "إنشاء حساب", "مستخدم جديد", "points", "rewards"],
    roles: ["admin"],
    group: "config",
  },
  {
    id: "redeem-points",
    href: "/dashboard/redeem-points",
    label: { ar: "استبدال النقاط", en: "Redeem Points" },
    keywords: ["نقاط", "محفظة", "wallet", "points", "redeem"],
    roles: ["admin"],
    group: "config",
  },
  {
    id: "mobile-codes",
    href: "/dashboard/code",
    label: { ar: "أكواد الجوال", en: "Mobile Codes" },
    keywords: ["اكواد", "جوال", "codes"],
    roles: ["admin", "employee"],
    group: "config",
  },
  {
    id: "app-uses",
    href: "/dashboard/uses",
    label: { ar: "طريقة الاستخدام", en: "App Usage" },
    keywords: ["استخدام", "uses"],
    roles: ["admin", "employee"],
    group: "config",
  },
  {
    id: "subscribers",
    href: "/dashboard/subscribers",
    label: { ar: "المشتركين", en: "Subscribers" },
    keywords: ["مشتركين", "subscribers"],
    roles: ["admin", "employee"],
    group: "config",
  },
  {
    id: "messages",
    href: "/dashboard/messages",
    label: { ar: "رسائل التواصل", en: "Contact Messages" },
    keywords: ["رسائل", "تواصل", "messages"],
    roles: ["admin", "employee"],
    group: "config",
  },
  {
    id: "settings",
    href: "/dashboard/settings",
    label: { ar: "إعدادات النظام", en: "System Settings" },
    keywords: ["اعدادات", "واتساب", "settings"],
    roles: ["admin"],
    group: "config",
  },
];

export function filterNavItemsByRole(
  role: UserRole | null,
  negotationStatus: string | null
): DashboardNavItem[] {
  if (!role) return [];
  return DASHBOARD_NAV_ITEMS.filter((item) => {
    if (!item.roles.includes(role)) return false;
    if (item.requiresNegotiation && role === "employee" && negotationStatus !== "1") {
      return false;
    }
    return true;
  });
}
