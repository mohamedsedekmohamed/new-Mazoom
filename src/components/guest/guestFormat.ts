/** "08:30:15 PM" → "08:30 م" (the guest APIs send 12h times with seconds) */
export function formatGuestTime(time?: string | null): string {
  if (!time) return "";
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/.exec(time.trim());
  if (!m) return time;
  const [, h, min, ampm] = m;
  if (!ampm) return `${h}:${min}`;
  return `${h}:${min} ${ampm.toUpperCase() === "AM" ? "ص" : "م"}`;
}

/** "2026-12-19" → "اليوم" / "أمس" / "19 ديسمبر" (or with the year when it is not this year) */
export function formatGuestDay(date?: string | null, now: Date = new Date()): string {
  if (!date) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return date;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - d.getTime()) / 86_400_000);
  if (diffDays === 0) return "اليوم";
  if (diffDays === 1) return "أمس";
  return d.toLocaleDateString("ar-EG-u-nu-latn", {
    day: "numeric",
    month: "long",
    ...(d.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}
