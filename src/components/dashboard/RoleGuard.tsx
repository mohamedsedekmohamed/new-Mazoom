"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

interface RoleGuardProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowedRoles, children }) => {
  const router = useRouter();
  const { isHydrated, isAuthenticated, role } = useAuth();

  useEffect(() => {
    if (!isHydrated || !isAuthenticated) return;
    if (role && !allowedRoles.includes(role)) {
      router.replace("/auth/unauthorized");
    }
  }, [isHydrated, isAuthenticated, role, allowedRoles, router]);

  if (!isHydrated || !role || !allowedRoles.includes(role)) {
    return <LoadingSpinner />;
  }

  return <>{children}</>;
};
