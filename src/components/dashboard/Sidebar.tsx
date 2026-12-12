"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  CalendarCheck,
  Coins,
  CreditCard,
  Globe,
  Handshake,
  History,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Package,
  Palette,
  Phone,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { filterNavItemsByRole } from "@/constants/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { cn, matchesSearchText } from "@/utils/helpers";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

function renderNavIcon(id: string): React.ReactNode {
  const cls = "w-4 h-4 shrink-0";
  switch (id) {
    case "overview":
      return <LayoutDashboard className={cls} />;
    case "all-events":
      return <Calendar className={cls} />;
    case "private-invitations":
      return <Sparkles className={cls} />;
    case "managers":
      return <ShieldCheck className={cls} />;
    case "users":
      return <Users className={cls} />;
    case "assistants":
    case "attendance-employee":
    case "attendance":
    case "attendance-data":
      return <UserCheck className={cls} />;
    case "packages":
      return <Package className={cls} />;
    case "pricing":
      return <Tag className={cls} />;
    case "reservations":
      return <CalendarCheck className={cls} />;
    case "negotiations":
      return <Handshake className={cls} />;
    case "negotiation-history":
      return <History className={cls} />;
    case "app-designs":
    case "web-designs":
      return <Palette className={cls} />;
    case "countries":
      return <Globe className={cls} />;
    case "currencies":
      return <Coins className={cls} />;
    case "phone-settings":
      return <Phone className={cls} />;
    case "payment-methods":
      return <CreditCard className={cls} />;
    case "redeem-points":
      return <Coins className={cls} />;
    case "wallet-charges":
      return <Wallet className={cls} />;
    case "whatsapp-web":
      return <MessageSquare className={cls} />;
    case "mobile-codes":
    case "app-uses":
      return <Smartphone className={cls} />;
    case "subscribers":
      return <Mail className={cls} />;
    case "messages":
      return <MessageSquare className={cls} />;
    case "settings":
      return <Settings className={cls} />;
    default:
      return <LayoutDashboard className={cls} />;
  }
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { role, negotationStatus } = useAuth();
  const { locale, dir, t } = useLocale();
  const [searchQuery, setSearchQuery] = useState("");

  const visibleItems = useMemo(
    () => filterNavItemsByRole(role, negotationStatus),
    [role, negotationStatus]
  );

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return visibleItems;
    return visibleItems.filter((item) => {
      const target = `${item.label.ar} ${item.label.en} ${item.keywords.join(" ")}`;
      return matchesSearchText(target, searchQuery);
    });
  }, [visibleItems, searchQuery]);

  const positionClass =
    dir === "rtl"
      ? cn("right-0 border-l", isOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0")
      : cn("left-0 border-r", isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0");

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed top-0 h-full w-64 z-40 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-300",
          positionClass
        )}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 shrink-0">
          <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <Image
              src="/assets/logo.webp"
              alt="Mazoom Logo"
              width={36}
              height={36}
              className="rounded-lg object-contain"
            />
            <span className="font-bold text-base text-slate-800 dark:text-white">
              {locale === "ar" ? "لوحة معزوم" : "Mazoom Admin"}
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Search */}
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="relative">
            <Search
              className={cn(
                "w-4 h-4 absolute top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                dir === "rtl" ? "right-3" : "left-3"
              )}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredItems[0]) {
                  router.push(filteredItems[0].href);
                  onClose();
                }
              }}
              placeholder={t.dashboard.sidebarSearch}
              className={cn(
                "w-full py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 ring-primary",
                dir === "rtl" ? "pr-9 pl-3" : "pl-9 pr-3"
              )}
            />
          </div>
        </div>

        {/* Nav List */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {filteredItems.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all",
                  isActive
                    ? "sidebar-active shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                {renderNavIcon(item.id)}
                <span className="truncate">{item.label[locale]}</span>
              </Link>
            );
          })}

          {filteredItems.length === 0 && (
            <p className="text-center py-8 text-xs text-slate-400">{t.common.noData}</p>
          )}
        </nav>
      </aside>
    </>
  );
};
