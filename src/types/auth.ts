export type UserRole = "admin" | "employee" | "scan_employee";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  mobile?: string;
  role?: UserRole;
  negotation_status?: number | string | null;
  image?: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
  remember?: boolean;
}

export interface LoginResponse {
  token: string;
  role: UserRole;
  user?: AuthUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  mobile: string;
  password: string;
  password_confirmation: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface AuthSession {
  token: string | null;
  role: UserRole | null;
  negotationStatus: string | null;
  user: AuthUser | null;
}

export interface AuthContextType {
  user: AuthUser | null;
  role: UserRole | null;
  token: string | null;
  negotationStatus: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  loginError: string | null;
  login: (payload: LoginPayload) => Promise<LoginResponse>;
  logout: () => void;
  hasRole: (allowedRoles: UserRole[]) => boolean;
}
