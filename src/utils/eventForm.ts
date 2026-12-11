/**
 * Helpers shared by the all-event and private-invitation forms, mirroring the
 * normalisation the legacy AddPage/EditPage submit handlers did.
 */

/** Truthy-ish backend flag (1, "1", true, "yes") → boolean. */
export const isOn = (v: unknown): boolean =>
  v === true || v === 1 || v === "1" || v === "yes";

/** congratulation_msg: null/undefined defaults to ON (legacy defaultValue: true). */
export const congratulationDefault = (v: unknown): boolean =>
  v === null || v === undefined ? true : !(v === false || v === 0 || v === "0");

/** `datetime-local` → `YYYY-MM-DD HH:mm:ss` (legacy send_date formatting). */
export const formatSendDate = (value: string): string => {
  const s = value.replace("T", " ").trim();
  return s.split(":").length === 2 ? `${s}:00` : s;
};

/** Backend `YYYY-MM-DD HH:mm:ss` → `datetime-local` value. */
export const toDateTimeLocal = (value?: string | null): string =>
  value ? value.replace(" ", "T").slice(0, 19) : "";

/** Append every non-empty value; Files are appended as-is. */
export function appendFields(
  fd: FormData,
  fields: Record<string, string | number | boolean | File | null | undefined>
): FormData {
  Object.entries(fields).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (value instanceof File) fd.append(key, value);
    else if (typeof value === "boolean") fd.append(key, value ? "1" : "0");
    else fd.append(key, String(value));
  });
  return fd;
}

export const YES_NO_OPTIONS = [
  { label: "نعم", value: "yes" },
  { label: "لا", value: "no" },
];

export const ONE_ZERO_OPTIONS = [
  { label: "نعم", value: "1" },
  { label: "لا", value: "0" },
];

export const GENDER_OPTIONS = [
  { label: "ذكر", value: "male" },
  { label: "أنثى", value: "female" },
];
