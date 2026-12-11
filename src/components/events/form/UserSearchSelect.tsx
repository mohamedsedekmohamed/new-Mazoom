"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, X } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { eventsService, type UserOption } from "@/services/events.service";
import { cn } from "@/utils/helpers";

interface UserSearchSelectProps {
  label: string;
  value: string;
  onChange: (userId: string) => void;
  required?: boolean;
  error?: string;
  placeholder?: string;
}

const formatUser = (u: UserOption) => (u.mobile ? `${u.name} (${u.mobile})` : u.name);

/**
 * Async searchable user picker — port of legacy `UI/SearchUserapi.jsx`.
 * - Options: GET /admin/events/users_lists?search=
 * - Preloads the selected label on edit: GET /admin/users/:id
 * Used by both the all-event and private-invitation forms.
 */
export const UserSearchSelect: React.FC<UserSearchSelectProps> = ({
  label,
  value,
  onChange,
  required,
  error,
  placeholder = "ابحث بالاسم أو رقم الجوال",
}) => {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("");
  const debounced = useDebounce(term, 350);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const optionsQuery = useQuery({
    queryKey: ["event-form", "users-lists", debounced],
    queryFn: () => eventsService.searchUsers(debounced),
    enabled: open,
  });

  const selectedQuery = useQuery({
    queryKey: ["event-form", "user", value],
    queryFn: () => eventsService.getUserById(value),
    enabled: Boolean(value) && !selectedLabel,
  });

  const displayLabel =
    selectedLabel || (selectedQuery.data ? formatUser(selectedQuery.data) : value ? `#${value}` : "");

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="space-y-1.5" ref={wrapperRef}>
      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
        {required && <span className="text-red-500 mx-1">*</span>}
      </label>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={cn(
            "w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border text-right cursor-pointer",
            error ? "border-red-400" : "border-slate-200 dark:border-slate-700"
          )}
        >
          <span className={displayLabel ? "text-slate-800 dark:text-slate-100" : "text-slate-400"}>
            {displayLabel || "اختر المستخدم"}
          </span>
          {value ? (
            <X
              className="w-4 h-4 text-slate-400 hover:text-red-500"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedLabel("");
                onChange("");
              }}
            />
          ) : (
            <Search className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {open && (
          <div className="absolute z-30 mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg">
            <div className="p-2">
              <input
                autoFocus
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder={placeholder}
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
              />
            </div>
            <ul className="max-h-60 overflow-y-auto pb-2">
              {optionsQuery.isFetching && (
                <li className="flex justify-center py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                </li>
              )}
              {!optionsQuery.isFetching && (optionsQuery.data?.length ?? 0) === 0 && (
                <li className="px-4 py-3 text-xs text-slate-400 text-center">لا توجد نتائج</li>
              )}
              {optionsQuery.data?.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLabel(formatUser(u));
                      onChange(String(u.id));
                      setOpen(false);
                    }}
                    className={cn(
                      "w-full text-right px-4 py-2 text-sm hover:bg-primary/10 cursor-pointer",
                      String(u.id) === value && "bg-primary/10 font-bold text-primary"
                    )}
                  >
                    {formatUser(u)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
};
