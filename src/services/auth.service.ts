import { api } from "@/lib/axios";
import type {
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  UserRole,
} from "@/types";

interface RawLoginResponse {
  token: string;
  role: UserRole;
  user?: {
    id: number;
    name: string;
    email: string;
    mobile?: string;
    role?: UserRole;
    negotation_status?: number | string | null;
    image?: string | null;
  };
}

export const authService = {
  /** POST /api/login_admin */
  login: async (payload: Pick<LoginPayload, "email" | "password">): Promise<LoginResponse> => {
    const { data } = await api.post<RawLoginResponse>("/api/login_admin", payload);
    return {
      token: data.token,
      role: data.role,
      user: data.user,
    };
  },

  /** POST /api/register (if enabled on backend) */
  register: async (payload: RegisterPayload): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>("/api/register", payload);
    return data;
  },

  /** POST /api/forgot-password (if enabled on backend) */
  forgotPassword: async (payload: ForgotPasswordPayload): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>("/api/forgot-password", payload);
    return data;
  },
};
