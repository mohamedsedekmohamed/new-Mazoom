export interface ManagerItem {
  id: number;
  name: string;
  email: string;
  mobile: string;
  role?: string;
  created_at?: string;
}

export interface ClientUserItem {
  id: number;
  name: string;
  email?: string;
  mobile: string;
  mobile_code?: string;
  country_code?: string;
  status?: number | string;
  balance?: number;
  offer?: { id?: number; ar_name?: string } | null;
  created_at?: string;
}

export interface UserSubscriberItem {
  id: number;
  user_id: number;
  package_id?: number;
  users_count?: number;
  price?: number;
  status?: string;
  start_date?: string;
  end_date?: string;
}

export interface AssistantItem {
  id: number;
  name: string;
  email?: string;
  mobile_code?: string;
  mobile: string;
  role?: string;
  user_type?: string;
  employee_gender?: string;
  salary?: number | string;
  holiday?: string;
  appointment_from?: string;
  appointment_to?: string;
  pass?: string;
  negotation_status?: number | string;
  created_at?: string;
}

export interface AttendanceRecord {
  id: number;
  user_id?: number;
  user?: { id?: number; name?: string; mobile?: string } | null;
  from_date?: string;
  from_time?: string;
  to_date?: string;
  to_time?: string;
  by_admin?: number | string;
  assistant_id?: number;
  assistant_name?: string;
  date?: string;
  attend_time?: string | null;
  departure_time?: string | null;
  lat?: string | number | null;
  long?: string | number | null;
  image?: string | null;
  status?: string;
  created_at?: string;
}

export interface PackageItem {
  id: number;
  ar_name: string;
  en_name?: string;
  users_count: number;
  price: number;
  currency_id?: number;
  currency?: string | { ar_name?: string; en_name?: string } | null;
  type?: string;
  image?: string | null;
  description?: string;
}

export interface PricingItem {
  id: number;
  ar_title: string;
  en_title?: string;
  users_count: string | number;
  price: Array<{ currency_id: number; price: number; discount?: number; final_price?: number }> | string | number;
  description?: string[] | string;
}

export interface PricingCurrenciesResponse {
  success: PricingItem[];
  currencies: CurrencyItem[];
}

/**
 * GET /admin/reservation — a reservation is made from an order: the backend fills the event fields, mobile,
 * package price, gender, employee name and country from the order and the customer's nearest event.
 * (employees_count and image were removed by the backend.)
 */
export interface ReservationItem {
  id: number;
  order_id?: number | null;
  user_id?: number | null;
  event_name?: string | null;
  event_date?: string | null;
  event_address?: string | null;
  events_count?: number | string | null;
  package_price?: number | string | null;
  employee_price?: number | string | null;
  mobile?: string | null;
  gender?: string | null;
  employee_name?: string | null;
  office_name?: string | null;
  office_rate?: number | string | null;
  country_id?: number | null;
  country_name?: string | null;
  status?: string | null;
  country?: { id: number; name: string } | null;
  user?: { id: number; name: string; mobile?: string | null } | null;
  created_at?: string;
  updated_at?: string;
}

/** POST /admin/reservation and POST /admin/reservation/{id} (JSON) */
export interface ReservationPayload {
  order_id: number;
  employee_price: number;
  office_name?: string | null;
  /** required by the backend when office_name is filled */
  office_rate?: string | null;
}

/** Filters of GET /admin/reservation and GET /admin/reservation/report */
export interface ReservationFilters {
  countryId?: string;
  /** YYYY-MM-DD, on event_date */
  dateFrom?: string;
  dateTo?: string;
}

export interface ReservationUserOption {
  id: number;
  name: string;
  mobile?: string | null;
}

/** GET /admin/reservation/user-orders?user_id → { orders } */
export interface ReservationOrder {
  id: number;
  order_date?: string | null;
  total?: number | string | null;
  operation_date?: string | null;
  type?: string | null;
}

/** GET /admin/reservation/report: the same totals for all reservations, the paid ones and the unpaid ones */
export interface ReservationReport {
  event_user_count?: number;
  package_price?: number;
  scan_employee_price?: number;
  total_price_employee?: number;
  final_price?: number;
  paid_package_price?: number;
  paid_scan_employee_price?: number;
  paid_total_price_employee?: number;
  paid_final_price?: number;
  not_paid_package_price?: number;
  not_paid_scan_employee_price?: number;
  not_paid_total_price_employee?: number;
  not_paid_final_price?: number;
}

export interface CurrencyItem {
  id: number;
  ar_name: string;
  en_name?: string;
  code?: string;
  symbol?: string;
}

export interface CountryItem {
  id: number;
  name?: string;
  /** IANA zone (e.g. Asia/Riyadh); drives the check-in time in the congratulation message */
  time_zone?: string | null;
  status?: string | number | boolean;
  ar_name?: string;
  en_name?: string;
  code?: string;
}

export interface PhoneSettingItem {
  id: number;
  country_name?: string;
  phone_numer_id?: string;
  phone_number_id?: string;
  phone_number?: string;
  sender_id?: string;
  status:number;
}

export interface PaymentGatewayItem {
  id: number;
  name: string;
  description?: string;
  type?: "phone" | "link" | string;
  status?: string | number;
  icon?: string | null;
}

export interface PaymentMethodItem {
  id: number;
  user_name?: string;
  user_email?: string;
  user_mobile?: string;
  ar_name?: string;
  en_name?: string;
  package?: string;
  package_name?: string;
  price?: number | string;
  amount?: number | string;
  status?: string | number;
  is_paid?: string | number;
  image?: string | null;
  receipt?: string | null;
  currency?: string;
  created_at?: string;
}

export interface NegotiationItem {
  id: number;
  user_id?: number;
  user_name?: string;
  user_email?: string;
  user_mobile?: string;
  mobile?: string;
  package?: string;
  package_price?: number | string;
  amount?: number;
  status?: string;
  notes?: string;
  created_at?: string;
}

export interface DesignItem {
  id: number;
  ar_name: string;
  en_name?: string;
  file: string;
}

export interface MobileCodeItem {
  id: number;
  code: string;
  country_code?: string;
  ar_country_name?: string;
  en_country_name?: string;
  country_name?: string;
  status?: string | number;
  currency_id?: number;
  currency?: { id: number; ar_name: string } | null;
}

export interface UseItem {
  id: number;
  ar_desc?: string;
  en_desc?: string;
  link?: string;
  ar_title?: string;
  en_title?: string;
  file?: string | null;
}

export interface SystemSettings {
  id?: number;
  ar_website_name?: string;
  en_website_name?: string;
  ar_title?: string;
  en_title?: string;
  ar_description?: string;
  en_description?: string;
  ar_key_words?: string;
  en_key_words?: string;
  email?: string;
  mobile?: string;
  whatsapp?: string;
  facebook_link?: string;
  instgram_link?: string;
  twitter_link?: string;
  linkedin_link?: string;
  youtube_link?: string;
  logo?: string | null;
  sender_id?: string;
  phone_numer_id?: string;
  access_token?: string;
  kw_sender_id2?: string;
  kw_phone_numer_id2?: string;
  kw_access_token2?: string;
  sa_sender_id?: string;
  sa_phone_numer_id?: string;
  sa_access_token?: string;
  sa_sender_id2?: string;
  sa_phone_numer_id2?: string;
  sa_access_token2?: string;
}

export interface SubscriberItem {
  id: number;
  email: string;
  seen?: number | boolean;
  created_at?: string;
}

export interface ContactMessageItem {
  id: number;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  mobile?: string;
  message: string;
  seen?: number | boolean;
  created_at?: string;
}

export interface OfferOptionItem {
  id: number;
  ar_name: string;
  en_name?: string;
  price?: number | string;
  users_count?: number | string;
}

export interface UserOrderItem {
  id: number;
  user_id?: number;
  type?: "offer" | "fixed-price" | string;
  start_subscription_date?: string;
  duration_type?: "day" | "month" | "year" | string;
  duration?: number | string;
  payment_type?: string;
  employee_gender?: string;
  is_paid?: string;
  users_count?: number | string;
  total?: number | string;
  currency_id?: number | string;
  offer_id?: number | string;
  operation_date?: string;
  payment_method?: string;
  payment_method_type?: string;
  payment_description?: string;
}

export interface UserCreateListsResponse {
  offers?: OfferOptionItem[];
  currencies?: CurrencyItem[];
}

export interface AssistantLocationLog {
  id: number;
  router_ip?: string;
  locations?: Array<{ lat: number | string; lng: number | string }>;
  created_at?: string;
}

export interface AssistantAttendanceDay {
  date?: string;
  day?: string;
  status?: "present" | "absent" | "upcoming" | "holiday" | string;
  check_in?: string | null;
  check_out?: string | null;
  late_minutes?: number;
  early_leave_minutes?: number;
  overtime_minutes?: number;
  image?: string | null;
  second_image?: string | null;
}

export interface AssistantAttendanceReport {
  user?: {
    id?: number;
    name?: string;
    salary?: number | string;
    appointment_from?: string;
    appointment_to?: string;
    holiday?: string;
  };
  present_days?: number;
  present_days_with_holidays?: number;
  holiday_days?: number;
  absence_days?: number;
  late_minutes?: number;
  early_leave_minutes?: number;
  overtime_minutes?: number;
  basic_salary?: number | string;
  earned_salary_so_far?: number | string;
  addition_amount?: number | string;
  deduction_amount?: number | string;
  final_salary?: number | string;
  daily_details?: AssistantAttendanceDay[];
}

export interface NegotiationDetail extends NegotiationItem {
  package_ar_name?: string;
  package_en_name?: string;
  package_users_count?: number | string;
  package_price?: number | string;
  package_description?: string[];
}


export interface RedeemPointWallet {
  mony: number;
  currency_id: number;
}

export interface RedeemPointItem {
  id: number;
  point: number;
  wallet: RedeemPointWallet[];
  created_at?: string;
  updated_at?: string;
}

export interface RedeemPointsResponse {
  Item: RedeemPointItem | null;
  currencies: CurrencyItem[];
}

/** GET / POST /admin/point_settings — points users get automatically */
export interface PointSettings {
  id?: number;
  make_account: number | string;
  new_user: number | string;
  created_at?: string;
  updated_at?: string;
}

export interface PointSettingsPayload {
  make_account: number;
  new_user: number;
}

/** Wallet charge request (GET /admin/wallet_charges/pending | /history) */
export type WalletChargeStatus = "pending" | "approve" | "reject";

export interface WalletChargeItem {
  id: number;
  user_id: number | null;
  user_name: string | null;
  user_mobile: string | null;
  user_mobile_code: string | null;
  payment_method_id: number | null;
  payment_method_name: string | null;
  currency_id: number | null;
  currency_name: string | null;
  currency_ar_name: string | null;
  amount: number;
  status: WalletChargeStatus;
  reject_reason: string | null;
  created_at: string;
}

export interface WalletChargeUpdatePayload {
  payment_method_id?: number;
  currency_id?: number;
  amount?: number;
  reject_reason?: string | null;
}
