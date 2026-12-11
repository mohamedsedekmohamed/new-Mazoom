"use client";

import React from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";

interface StatusBadgeProps {
  status: string | number | boolean | null | undefined;
  trueLabel?: string;
  falseLabel?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  trueLabel = "نعم",
  falseLabel = "لا",
}) => {
  if (typeof status === "boolean") {
    return (
      <Badge variant={status ? "success" : "neutral"}>
        {status ? trueLabel : falseLabel}
      </Badge>
    );
  }

  const normalized = String(status ?? "").toLowerCase();
  let variant: BadgeVariant = "neutral";
  let text = String(status ?? "-");

  if (["yes", "1", "true", "active", "accepted", "confirmed", "تم الحضور"].includes(normalized)) {
    variant = "success";
    if (normalized === "yes" || normalized === "1") text = trueLabel;
  } else if (["no", "0", "false", "refused", "failed", "deleted"].includes(normalized)) {
    variant = "danger";
    if (normalized === "no" || normalized === "0") text = falseLabel;
  } else if (["pending", "hold", "waiting"].includes(normalized)) {
    variant = "warning";
  }

  return <Badge variant={variant}>{text}</Badge>;
};
