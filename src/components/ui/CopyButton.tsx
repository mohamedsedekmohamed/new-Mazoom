"use client";

import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Check, Copy } from "lucide-react";
import { cn } from "@/utils/helpers";

export type CopyKind = "name" | "phone" | "text";

const LABELS: Record<CopyKind, { action: string; done: string }> = {
  name: { action: "نسخ الاسم", done: "تم نسخ الاسم" },
  phone: { action: "نسخ الرقم", done: "تم نسخ الرقم" },
  text: { action: "نسخ", done: "تم النسخ" },
};

/** Table headers that hold a person's name or phone number — those cells get a copy icon by themselves */
const NAME_HEADERS = new Set(["الاسم", "اسم المدعو", "اسم الدعوة", "المدعو", "العميل", "الموظف", "name"]);
const PHONE_HEADERS = new Set(["الجوال", "رقم الجوال", "رقم الهاتف", "الهاتف", "الموبايل", "mobile", "mobile number", "phone"]);

export function copyKindForHeader(header: string): CopyKind | null {
  const h = header.trim().toLowerCase();
  if (NAME_HEADERS.has(h)) return "name";
  if (PHONE_HEADERS.has(h)) return "phone";
  return null;
}

const EMPTY_VALUES = new Set(["", "-", "—", "N/A"]);
// Direction marks that sneak in around numbers in RTL text
const BIDI_MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/** What a person would copy: trimmed, single spaces, no hidden direction marks; null when there is nothing */
export function cleanCopyValue(value: unknown): string | null {
  if (value === null || value === undefined || typeof value === "boolean") return null;
  const text = String(value).replace(BIDI_MARKS, "").replace(/\s+/g, " ").trim();
  return EMPTY_VALUES.has(text) ? null : text;
}

/** The visible text of rendered cell content (strings, numbers and elements' children) */
export function nodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number" || typeof node === "bigint") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return nodeText(node.props.children);
  return "";
}

/** Copies text; falls back to a hidden textarea where the Clipboard API isn't available (http, old browsers) */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the textarea fallback
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export const CopyButton: React.FC<{ value: string; kind?: CopyKind; className?: string }> = ({ value, kind = "text", className }) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const labels = LABELS[kind];

  const onCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (await copyText(value)) {
      setCopied(true);
      // one toast at a time, however many cells are copied in a row
      toast.success(labels.done, { id: "copy-value" });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } else {
      toast.error("تعذر النسخ، انسخه يدوياً", { id: "copy-value" });
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      title={copied ? labels.done : labels.action}
      aria-label={`${copied ? labels.done : labels.action}: ${value}`}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md p-1 transition-colors duration-150 cursor-pointer",
        copied ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-700",
        className
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
};

/** Text followed by its copy icon; shows the text alone when there's nothing to copy */
export const CopyableText: React.FC<{ value: unknown; kind?: CopyKind; children?: React.ReactNode; className?: string }> = ({
  value,
  kind = "text",
  children,
  className,
}) => {
  const text = cleanCopyValue(value);
  const content = children ?? (value as React.ReactNode);
  if (!text) return <>{content}</>;
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1", className)}>
      <span className="min-w-0">{content}</span>
      <CopyButton value={text} kind={kind} />
    </span>
  );
};
