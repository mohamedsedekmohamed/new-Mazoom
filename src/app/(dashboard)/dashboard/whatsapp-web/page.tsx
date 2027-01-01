"use client";

import { MessageCircle } from "lucide-react";
import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { WhatsappWebView } from "@/components/waweb/WhatsappWebView";

export default function WhatsappWebPage() {
  return (
    <RoleGuard allowedRoles={["admin", "employee"]}>
      <div className="space-y-5">
        <div className="flex items-center gap-2.5 text-primary">
          <MessageCircle className="h-6 w-6" />
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">واتساب ويب</h1>
        </div>
        <WhatsappWebView />
      </div>
    </RoleGuard>
  );
}
