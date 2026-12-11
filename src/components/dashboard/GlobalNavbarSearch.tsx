"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, Search } from "lucide-react";
import { filterNavItemsByRole } from "@/constants/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { matchesSearchText } from "@/utils/helpers";
import { Modal } from "@/components/ui/Modal";

export const GlobalNavbarSearch: React.FC = () => {
  const router = useRouter();
  const { role, negotationStatus } = useAuth();
  const { locale, t } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");

  const availableItems = useMemo(
    () => filterNavItemsByRole(role, negotationStatus),
    [role, negotationStatus]
  );

  const filteredItems = useMemo(() => {
    if (!query.trim()) return availableItems.slice(0, 10);
    return availableItems.filter((item) => {
      const target = `${item.label.ar} ${item.label.en} ${item.keywords.join(" ")}`;
      return matchesSearchText(target, query);
    });
  }, [availableItems, query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleNavigate = (href: string) => {
    setIsOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="hidden sm:flex items-center justify-between gap-4 w-72 px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-primary/50 transition-colors text-xs cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="w-4 h-4 shrink-0" />
          <span className="truncate">{t.dashboard.globalSearchPlaceholder}</span>
        </span>
        <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[10px] font-bold">
          <Command className="w-3 h-3" />K
        </kbd>
      </button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t.dashboard.globalSearchPlaceholder}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredItems[0]) {
                  handleNavigate(filteredItems[0].href);
                }
              }}
              placeholder={t.common.searchPlaceholder}
              className="w-full pr-10 pl-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 ring-primary"
            />
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/50">
            {filteredItems.length === 0 ? (
              <p className="text-center py-8 text-sm text-slate-400">{t.common.noData}</p>
            ) : (
              filteredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.href)}
                  className="w-full flex items-center justify-between px-3 py-3 text-sm text-slate-700 dark:text-slate-200 hover:bg-primary/10 hover:text-primary rounded-lg transition-colors cursor-pointer"
                >
                  <span className="font-semibold">{item.label[locale]}</span>
                  <span className="text-xs text-slate-400">{item.href}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};
