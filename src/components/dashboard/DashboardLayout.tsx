"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { ThemeProvider } from "@/context/ThemeContext";
import type { UserRole } from "@/types";
import { cn } from "@/utils/helpers";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Header } from "@/components/dashboard/Header";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { ThemeCustomizerDrawer } from "@/components/dashboard/ThemeCustomizerDrawer";

interface DashboardLayoutProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

const DashboardShell: React.FC<DashboardLayoutProps> = ({ children, allowedRoles }) => {
  const router = useRouter();
  const { isAuthenticated, isHydrated, role, hasRole } = useAuth();
  const { dir, t } = useLocale();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;
    if (!isAuthenticated) {
      router.replace("/auth/login");
      return;
    }
    if (allowedRoles && !hasRole(allowedRoles)) {
      router.replace("/auth/unauthorized");
    }
  }, [isHydrated, isAuthenticated, allowedRoles, hasRole, router]);

  if (!isHydrated || !isAuthenticated) {
    return <LoadingSpinner fullScreen text={t.common.loading} />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <LoadingSpinner fullScreen text={t.common.loading} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className={cn("min-h-screen transition-all", dir === "rtl" ? "lg:mr-64" : "lg:ml-64")}>
        <Header onMenuToggle={() => setSidebarOpen((prev) => !prev)} />
        <main className="pt-16 min-h-screen">
          <div className="p-4 md:p-6">{children}</div>
        </main>
      </div>

      <ThemeCustomizerDrawer />
    </div>
  );
};

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  allowedRoles,
}) => {
  return (
    <ThemeProvider>
      <DashboardShell allowedRoles={allowedRoles}>{children}</DashboardShell>
    </ThemeProvider>
  );
};
