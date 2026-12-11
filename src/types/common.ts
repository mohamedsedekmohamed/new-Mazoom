export type AppLocale = "ar" | "en";
export type LayoutDirection = "rtl" | "ltr";

export interface LocalizedString {
  ar?: string;
  en?: string;
}

export interface SelectOption<TValue extends string | number = string> {
  label: string;
  value: TValue;
  subtext?: string;
}

export interface PaginatedMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta?: PaginatedMeta;
  isServerPaginated?: boolean;
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
}

export interface ApiSuccessResponse<T = unknown> {
  status?: boolean | string | number;
  message?: string;
  data?: T;
}

export interface ApiValidationErrors {
  [field: string]: string[];
}

export interface ApiErrorResponseBody {
  message?: string;
  error?: string | { message?: string };
  errors?: ApiValidationErrors | string;
}

export interface ParsedApiError {
  statusCode: number | null;
  category: "auth" | "network" | "rate-limit" | "server" | "validation" | "general";
  message: string;
  fieldErrors: Record<string, string>;
}
