"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Plus,
  Sparkles,
  Users,
  UserCheck,
  Calendar,
  CalendarCheck,
  CalendarX,
  CalendarDays,
  Trash2,
  UsersRound,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale } from "@/context/LocaleContext";
import { THEME_COLOR_MAP, useTheme } from "@/context/ThemeContext";
import { adminService } from "@/services/admin.service";
import { CardSkeleton } from "@/components/ui/Skeleton";

export default function DashboardOverviewPage() {
  const { locale, t } = useLocale();
  const { themeColor } = useTheme();
  const primaryHex = THEME_COLOR_MAP[themeColor].primary;

  const dashboardQuery = useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: () => adminService.dashboard.getOverview(),
  });

  const isLoading = dashboardQuery.isLoading;

  const dashboardData = dashboardQuery.data || {
    scan_employees: 0,
    employees: 0,
    users: 0,
    close_event: 0,
    current_event: 0,
    un_close_event: 0,
    deleted_events: 0,
    deleted_custom_events: 0,
    custom_events: 0,
  };

  const chartData = [
    { name: locale === "ar" ? "الموظفين" : "Employees", count: dashboardData.employees },
    { name: locale === "ar" ? "المستخدمين" : "Users", count: dashboardData.users },
    { name: locale === "ar" ? "الأحداث" : "Events", count: dashboardData.current_event },
    { name: locale === "ar" ? "الأحداث الخاصة" : "Custom Events", count: dashboardData.custom_events },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5 text-primary">
          <LayoutDashboard className="w-6 h-6" />
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            {t.dashboard.overview}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/all-event/add"
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t.events.addEvent}</span>
          </Link>
          <Link
            href="/dashboard/privateinvitations/add"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary/50"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            <span>{t.nav.privateInvitations}</span>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <CardSkeleton count={9} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {[
            {
              title: locale === "ar" ? "موظفو المسح" : "Scan Employees",
              value: dashboardData.scan_employees,
              icon: <UserCheck className="w-5 h-5 text-primary" />,
              color: "bg-blue-50 dark:bg-blue-900/20",
              href: "#",
            },
            {
              title: locale === "ar" ? "الموظفين" : "Employees",
              value: dashboardData.employees,
              icon: <UsersRound className="w-5 h-5 text-primary" />,
              color: "bg-green-50 dark:bg-green-900/20",
              href: "#",
            },
            {
              title: locale === "ar" ? "المستخدمين" : "Users",
              value: dashboardData.users,
              icon: <Users className="w-5 h-5 text-primary" />,
              color: "bg-purple-50 dark:bg-purple-900/20",
              href: "/dashboard/users",
            },
            {
              title: locale === "ar" ? "الأحداث المغلقة" : "Closed Events",
              value: dashboardData.close_event,
              icon: <CalendarCheck className="w-5 h-5 text-primary" />,
              color: "bg-emerald-50 dark:bg-emerald-900/20",
              href: "/dashboard/all-event",
            },
            {
              title: locale === "ar" ? "الأحداث الحالية" : "Current Events",
              value: dashboardData.current_event,
              icon: <Calendar className="w-5 h-5 text-primary" />,
              color: "bg-amber-50 dark:bg-amber-900/20",
              href: "/dashboard/all-event",
            },
            {
              title: locale === "ar" ? "الأحداث غير المغلقة" : "Unclosed Events",
              value: dashboardData.un_close_event,
              icon: <CalendarX className="w-5 h-5 text-primary" />,
              color: "bg-rose-50 dark:bg-rose-900/20",
              href: "/dashboard/all-event",
            },
            {
              title: locale === "ar" ? "الأحداث المحذوفة" : "Deleted Events",
              value: dashboardData.deleted_events,
              icon: <Trash2 className="w-5 h-5 text-primary" />,
              color: "bg-slate-50 dark:bg-slate-800",
              href: "#",
            },
            {
              title: locale === "ar" ? "الأحداث الخاصة المحذوفة" : "Deleted Custom Events",
              value: dashboardData.deleted_custom_events,
              icon: <CalendarX className="w-5 h-5 text-primary" />,
              color: "bg-red-50 dark:bg-red-900/20",
              href: "#",
            },
            {
              title: locale === "ar" ? "الأحداث الخاصة" : "Custom Events",
              value: dashboardData.custom_events,
              icon: <CalendarDays className="w-5 h-5 text-primary" />,
              color: "bg-indigo-50 dark:bg-indigo-900/20",
              href: "/dashboard/privateinvitations",
            },
          ].map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group relative overflow-hidden bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {card.title}
                </span>
                <div className={`w-9 h-9 rounded-xl ${card.color} flex items-center justify-center`}>
                  {card.icon}
                </div>
              </div>
              <p className="text-3xl font-black text-slate-800 dark:text-white">
                {card.value.toLocaleString()}
              </p>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary opacity-80 group-hover:opacity-100 transition-opacity" />
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-800 dark:text-white mb-4">
            {locale === "ar" ? "ملخص النشاط العام" : "Activity Summary"}
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="primaryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={primaryHex} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={primaryHex} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke={primaryHex}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#primaryGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-5 shadow-sm flex flex-col">
          <h2 className="text-base font-bold text-slate-800 dark:text-white mb-4">
            {locale === "ar" ? "ملخص سريع" : "Quick Summary"}
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <UserCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    {locale === "ar" ? "موظفو المسح" : "Scan Employees"}
                  </p>
                  <p className="text-xs text-slate-400">{locale === "ar" ? "عدد الموظفين المسجلين" : "Registered employees"}</p>
                </div>
              </div>
              <p className="text-lg font-black text-slate-800 dark:text-white">
                {dashboardData.scan_employees.toLocaleString()}
              </p>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <UsersRound className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    {locale === "ar" ? "إجمالي الأحداث" : "Total Events"}
                  </p>
                  <p className="text-xs text-slate-400">{locale === "ar" ? "جميع الأحداث" : "All events combined"}</p>
                </div>
              </div>
              <p className="text-lg font-black text-slate-800 dark:text-white">
                {(dashboardData.close_event + dashboardData.current_event + dashboardData.un_close_event).toLocaleString()}
              </p>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <CalendarDays className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">
                    {locale === "ar" ? "الأحداث الخاصة" : "Custom Events"}
                  </p>
                  <p className="text-xs text-slate-400">{locale === "ar" ? "الأحداث المخصصة" : "Customized events"}</p>
                </div>
              </div>
              <p className="text-lg font-black text-slate-800 dark:text-white">
                {dashboardData.custom_events.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
