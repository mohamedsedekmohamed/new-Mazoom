/** One price per currency (GET / → Pricing[].price) */
export interface LandingPlanPrice {
  price: number;
  discount: number;
  currency_id: number;
  final_price: number;
}

/** GET / → Pricing[] (format changed Dec 2026: per-currency prices + description bullets, no feature flags) */
export interface LandingPlan {
  id: number;
  ar_title: string;
  en_title?: string;
  users_count: number;
  price: LandingPlanPrice[];
  description: string[] | null;
  created_at?: string;
  updated_at?: string;
}

export interface LandingDesign {
  id: number;
  ar_name: string;
  en_name: string;
  file: string;
  type?: string;
}

export interface LandingHomeResponse {
  Pricing: LandingPlan[];
  Desgins: LandingDesign[];
  /** second designs list returned by GET / */
  desgns_2: LandingDesign[];
}

export interface ContactFormPayload {
  first_name: string;
  last_name: string;
  mobile: string;
  email: string;
  message: string;
}

export interface SubscribePayload {
  email: string;
}

export interface TestimonialItem {
  id: number;
  name: string;
  role: string;
  text: string;
  rating: number;
}
