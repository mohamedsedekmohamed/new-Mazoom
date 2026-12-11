import axios from "axios";
import { ENV } from "@/constants/env";
import { api } from "@/lib/axios";
import type {
  ContactFormPayload,
  LandingHomeResponse,
  SubscribePayload,
} from "@/types";

export const LANDING_KEYS = {
  home: ["landing", "home"] as const,
};

export const landingService = {
  /**
   * GET / -> returns Pricing, Desgins and desgns_2 for public landing pages.
   * Uses a plain CORS-simple GET (no custom headers) because mazoom.online
   * rejects OPTIONS preflight (405) on the root '/' web route.
   */
  getHomeData: async (): Promise<LandingHomeResponse> => {
    const { data } = await axios.get<Partial<LandingHomeResponse>>(`${ENV.API_BASE_URL}/`);
    const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
    return {
      Pricing: list<LandingHomeResponse["Pricing"][number]>(data?.Pricing).map((plan) => ({
        ...plan,
        users_count: Number(plan.users_count) || 0,
        price: list(plan.price),
        description: Array.isArray(plan.description) ? plan.description.filter(Boolean) : null,
      })),
      Desgins: list(data?.Desgins),
      desgns_2: list(data?.desgns_2),
    };
  },

  /** POST /contact-us */
  submitContact: async (payload: ContactFormPayload): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>("/contact-us", payload);
    return data;
  },

  /** POST /ar-subscribe */
  subscribeNewsletter: async (payload: SubscribePayload): Promise<{ message?: string }> => {
    const { data } = await api.post<{ message?: string }>("/ar-subscribe", payload);
    return data;
  },
};
