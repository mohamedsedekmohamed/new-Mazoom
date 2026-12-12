import { adminService } from "@/services/admin.service";
import type { CrudFormField, FormSelectOption } from "@/components/dashboard/CrudFormPage";

const STATUS_ACTIVE_OPTIONS: FormSelectOption[] = [
  { label: "نشط", value: "1" },
  { label: "غير نشط", value: "0" },
];

async function loadMobileCodeOptions(): Promise<FormSelectOption[]> {
  const res = await adminService.mobileCodes.list(1, "");
  return res.data.map((c) => ({
    label: `${c.ar_country_name || c.country_code || ""} (${c.code})`,
    value: c.code,
  }));
}

async function loadCurrencyOptions(): Promise<FormSelectOption[]> {
  const res = await adminService.currencies.list(1, "");
  return res.data.map((c) => ({
    label: `${c.ar_name}${c.en_name ? ` (${c.en_name})` : ""}`,
    value: String(c.id),
  }));
}

async function loadMobileCodeCurrencyOptions(): Promise<FormSelectOption[]> {
  const currencies = await adminService.mobileCodes.getCurrencies();
  return currencies.map((c) => ({
    label: c.ar_name,
    value: String(c.id),
  }));
}

async function loadAttendanceUserOptions(): Promise<FormSelectOption[]> {
  const users = await adminService.attendance.getUsersList();
  return users.map((u) => ({
    label: u.name,
    value: String(u.id),
  }));
}

async function loadTimeZoneOptions(): Promise<FormSelectOption[]> {
  const zones = await adminService.countries.timeZones();
  return zones.map((z) => ({ label: z, value: z }));
}

async function loadPhoneCountryOptions(): Promise<FormSelectOption[]> {
  const items = await adminService.phoneSettings.getCountryLists();
  return items.map((c) => ({
    label: c.name,
    value: String(c.id),
  }));
}

export const MANAGER_FORM_FIELDS: CrudFormField[] = [
  { name: "name", label: "الاسم", type: "text", required: true },
  { name: "email", label: "البريد الإلكتروني", type: "email", required: true },
  { name: "mobile", label: "رقم الجوال", type: "text", required: true },
  { name: "password", label: "كلمة المرور", type: "password", required: true },
];

export const USER_FORM_FIELDS: CrudFormField[] = [
  { name: "name", label: "الاسم", type: "text", required: true },
  {
    name: "mobile_code",
    label: "كود الدولة",
    type: "select",
    loadOptions: loadMobileCodeOptions,
  },
  { name: "mobile", label: "رقم الجوال", type: "text", required: true },
  { name: "email", label: "البريد الإلكتروني", type: "email" },
  { name: "password", label: "كلمة المرور", type: "password", required: true },
];

export const ASSISTANT_FORM_FIELDS: CrudFormField[] = [
  { name: "name", label: "الاسم", type: "text", required: true },
  {
    name: "mobile_code",
    label: "كود الدولة",
    type: "select",
    loadOptions: loadMobileCodeOptions,
  },
  { name: "mobile", label: "رقم الجوال", type: "text", required: true },
  {
    name: "user_type",
    label: "الدور الوظيفي",
    type: "select",
    required: true,
    options: [
      { label: "موظف الشركة", value: "employee" },
      { label: "موظف دخول المناسبة", value: "scan_employee" },
    ],
  },
  {
    name: "employee_gender",
    label: "النوع",
    type: "select",
    options: [
      { label: "ذكر", value: "male" },
      { label: "أنثى", value: "female" },
    ],
  },
  { name: "salary", label: "الراتب الأساسي", type: "number" },
  {
    name: "holiday",
    label: "الإجازة الأسبوعية",
    type: "select",
    options: [
      { label: "الأحد", value: "Sunday" },
      { label: "الاثنين", value: "Monday" },
      { label: "الثلاثاء", value: "Tuesday" },
      { label: "الأربعاء", value: "Wednesday" },
      { label: "الخميس", value: "Thursday" },
      { label: "الجمعة", value: "Friday" },
      { label: "السبت", value: "Saturday" },
    ],
  },
  { name: "appointment_from", label: "بداية الدوام", type: "time" },
  { name: "appointment_to", label: "نهاية الدوام", type: "time" },
  { name: "email", label: "البريد الإلكتروني", type: "email" },
  { name: "password", label: "كلمة المرور", type: "password", required: true },
  {
    name: "negotation_status",
    label: "صلاحية المفاوضات",
    type: "select",
    options: STATUS_ACTIVE_OPTIONS,
    defaultValue: "0",
  },
];

export const ATTENDANCE_FORM_FIELDS: CrudFormField[] = [
  {
    name: "user_id",
    label: "الموظف",
    type: "select",
    required: true,
    loadOptions: loadAttendanceUserOptions,
  },
  { name: "from_date", label: "من تاريخ", type: "date", required: true },
  { name: "from_time", label: "من وقت", type: "time" },
  { name: "to_date", label: "إلى تاريخ", type: "date", required: true },
  { name: "to_time", label: "إلى وقت", type: "time" },
];

export const COUNTRY_FORM_FIELDS: CrudFormField[] = [
  { name: "name", label: "اسم الدولة", type: "text", required: true },
  {
    name: "time_zone",
    label: "المنطقة الزمنية",
    type: "select",
    required: true,
    loadOptions: loadTimeZoneOptions,
  },
  {
    name: "status",
    label: "الحالة",
    type: "select",
    options: STATUS_ACTIVE_OPTIONS,
    defaultValue: "1",
  },
];

export const PHONE_SETTING_FORM_FIELDS: CrudFormField[] = [
  {
    name: "country_id",
    label: "الدولة",
    type: "select",
    required: true,
    loadOptions: loadPhoneCountryOptions,
  },
  { name: "sender_id", label: "Sender ID", type: "text", required: true },
  { name: "phone_number", label: "رقم الهاتف", type: "text", required: true },
  { name: "phone_numer_id", label: "معرف رقم الهاتف", type: "text", required: true },
  {
    name: "status",
    label: "الحالة",
    type: "select",
    options: STATUS_ACTIVE_OPTIONS,
    defaultValue: "1",
  },
];

export const CURRENCY_FORM_FIELDS: CrudFormField[] = [
  { name: "ar_name", label: "الاسم بالعربية", type: "text", required: true },
  { name: "en_name", label: "الاسم بالإنجليزية", type: "text", required: true },
];

export const PACKAGE_FORM_FIELDS: CrudFormField[] = [
  { name: "ar_name", label: "الاسم بالعربية", type: "text", required: true },
  { name: "en_name", label: "الاسم بالإنجليزية", type: "text", required: true },
  { name: "users_count", label: "عدد المستخدمين", type: "number", required: true },
  { name: "price", label: "السعر", type: "number", required: true },
  {
    name: "currency_id",
    label: "العملة",
    type: "select",
    required: true,
    loadOptions: loadCurrencyOptions,
  },
  {
    name: "type",
    label: "نوع الباقة",
    type: "select",
    required: true,
    options: [
      { label: "رابط", value: "link" },
      { label: "رقم هاتف", value: "phone" },
      { label: "أخرى", value: "other" },
    ],
  },
  { name: "description", label: "الوصف", type: "textarea", colSpan: 3 },
  { name: "image", label: "صورة الباقة", type: "file", required: true, colSpan: 3 },
];

export const PRICING_FORM_FIELDS: CrudFormField[] = [
  { name: "ar_title", label: "العنوان بالعربية", type: "text", required: true },
  { name: "en_title", label: "العنوان بالإنجليزية", type: "text", required: true },
  { name: "users_count", label: "عدد الدعوات", type: "number", required: true },
];

export const RESERVATION_FORM_FIELDS: CrudFormField[] = [
  { name: "event_name", label: "اسم المناسبة", type: "text", required: true },
  { name: "event_date", label: "تاريخ المناسبة", type: "date", required: true },
  { name: "event_address", label: "عنوان المناسبة", type: "text", required: true },
  { name: "events_count", label: "عدد الدعوات", type: "number", required: true },
  { name: "package_price", label: "سعر الباقة", type: "number", required: true },
  { name: "mobile", label: "رقم الموبايل", type: "text", required: true },
  {
    name: "gender",
    label: "النوع",
    type: "select",
    required: true,
    options: [
      { label: "ذكر", value: "male" },
      { label: "أنثى", value: "female" },
    ],
  },
  { name: "employees_count", label: "عدد الموظفين", type: "number", required: true },
  { name: "employee_name", label: "اسم الموظف", type: "text", required: true },
  { name: "office_name", label: "اسم المكتب", type: "text", required: true },
  { name: "image", label: "صورة الحجز", type: "file", colSpan: 3 },
];

export const MOBILE_CODE_FORM_FIELDS: CrudFormField[] = [
  { name: "ar_country_name", label: "اسم الدولة بالعربية", type: "text", required: true },
  { name: "en_country_name", label: "اسم الدولة بالإنجليزية", type: "text", required: true },
  { name: "country_code", label: "اختصار الدولة (KW / SA)", type: "text", required: true },
  { name: "code", label: "الكود الدولي (+965)", type: "text", required: true },
  {
    name: "currency_id",
    label: "العملة",
    type: "select",
    required: true,
    loadOptions: loadMobileCodeCurrencyOptions,
  },
];

export const USE_FORM_FIELDS: CrudFormField[] = [
  { name: "ar_desc", label: "الوصف بالعربية", type: "textarea", required: true, colSpan: 3 },
  { name: "en_desc", label: "الوصف بالإنجليزية", type: "textarea", required: true, colSpan: 3 },
  { name: "link", label: "الرابط (http/https)", type: "text", required: true, colSpan: 3 },
];

export const DESIGN_FORM_FIELDS: CrudFormField[] = [
  { name: "ar_name", label: "الاسم بالعربية", type: "text", required: true },
  { name: "en_name", label: "الاسم بالإنجليزية", type: "text", required: true },
  { name: "file", label: "ملف التصميم", type: "file", required: true, colSpan: 3 },
];

export const PAYMENT_GATEWAY_FORM_FIELDS: CrudFormField[] = [
  { name: "name", label: "اسم وسيلة الدفع", type: "text", required: true },
  { name: "description", label: "الوصف / الرقم", type: "text", required: true },
  {
    name: "type",
    label: "النوع",
    type: "select",
    required: true,
    options: [
      { label: "رقم هاتف", value: "phone" },
      { label: "رابط", value: "link" },
    ],
  },
  {
    name: "status",
    label: "الحالة",
    type: "select",
    required: true,
    options: STATUS_ACTIVE_OPTIONS,
    defaultValue: "1",
  },
  { name: "icon", label: "الأيقونة", type: "file", required: true, colSpan: 3 },
];
