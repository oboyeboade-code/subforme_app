import { api, type ApiResponse } from "./client";

export type UserRole = "customer" | "vendor" | "admin" | "super-admin";

export interface IBaseUser {
  _id: string;
  email: string;
  phone?: string;
  role: UserRole;
  emailVerified: boolean;
  /** Preferred design, when the account has saved one. */
  uiVersion?: "editorial" | "modern";
  lastSignInAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IAdmin extends IBaseUser {
  permissions?: string[];
  region?: string;
  listingReviewCount?: number;
}

export interface ICartItem {
  id: string;
  qty: number;
}

export interface IWishlistItem {
  id: string;
  qty: 1;
}

export interface ICustomer extends IBaseUser {
  wishlist?: IWishlistItem[];
  cartItems?: ICartItem[];
  coins?: number;
  savedVendors?: string[];
  totalSpentNaira?: number;
  referralCode?: string;
  preferredPaymentChannel?: string;
  subscriptions?: string[];
}

export interface IVendor extends IBaseUser {
  vendorBusinessIds?: string[];
  isOwner?: boolean;
  totalRedemptions?: number;
  lastActiveAt?: string;
}

export interface ISuperAdmin extends IBaseUser {
  isGodMode?: boolean;
  canManageAdmins?: boolean;
  canAccessFinancials?: boolean;
  canManageSettings?: boolean;
  canPerformBackups?: boolean;
  twoFactorSecret?: string;
  managedAdmins?: string[];
}

export type User = IAdmin | ICustomer | IVendor | ISuperAdmin | IBaseUser;

export type LoginResponse = {
  role: UserRole;
  uiVersion?: "editorial" | "modern";
};

type MeResponse = {
  user: User;
};

export const authApi = {
  login(email: string, password: string): Promise<ApiResponse<LoginResponse>> {
    return api.post<LoginResponse>("/api/login", { email, password });
  },

  demoLogin(role: UserRole): Promise<ApiResponse<LoginResponse>> {
    return api.post<LoginResponse>("/api/demo-login", { role });
  },

  register(payload: Record<string, unknown>): Promise<ApiResponse<void>> {
    return api.post<void>("/api/register", payload);
  },

  logout(): Promise<ApiResponse<void>> {
    return api.post<void>("/api/logout");
  },

  forgotPassword(email: string): Promise<ApiResponse<void>> {
    return api.post<void>("/api/forgot-password", { email });
  },

  resetPassword(token: string, password: string): Promise<ApiResponse<void>> {
    return api.post<void>("/api/reset-password", { token, password });
  },

  me(): Promise<ApiResponse<MeResponse>> {
    return api.get<MeResponse>("/api/me");
  },

  getUserRole(): Promise<ApiResponse<UserRole | undefined>> {
    return api.get<UserRole | undefined>("/api/role");
  },
};
