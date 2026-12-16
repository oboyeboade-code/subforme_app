import { api, buildQueryString, type AdminListParams, type PaginatedResult } from "./client";
import { IBaseUser, IAdmin } from "./auth.api";

export type ProviderCategory = string;

export interface AdminSettings {
  providers: unknown[];
  services: unknown[];
  admins: AdminAccount[];
}

export interface IContactMessage {
  _id?: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  userId?: string;
  status: "pending" | "resolved" | "archived";
  ipAddress?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IListingRequest {
  _id?: string;
  userId: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  website?: string;
  address?: string;
  serviceName: string;
  category: string;
  pricing: string;
  estCodesPerMonth?: number;
  operatingHours?: string;
  description?: string;
  redemptionInstructions?: string;
  payoutMethod?: string;
  payoutName?: string;
  bankName?: string;
  accountNumber?: string;
  mobileNumber?: string;
  walletAddress?: string;
  platformFee?: number;
  termsAccepted: boolean;
  rejectionReason?: string;
  status: "pending" | "approved" | "rejected";
  reviewedBy?: string;
  reviewedAt?: string;
  uiVersion?: string;
  createdAt: string;
  updatedAt: string;
}

export type AdminOverviewMetrics = {
  providersCount: number;
  servicesCount: number;
  codesCount: number;
  activeProvidersCount: number;
  activeCodesCount?: number;
  unreadMessagesCount?: number;
  pendingRequestsCount?: number;
  systemStatus: string;
};

export interface AdminService {
  _id: string;
  vendorBusinessId: { _id: string; businessName: string };
  name: string;
  slug: string;
  description?: string;
  category: string;
  tags?: string[];
  image?: string;
  gallery?: string[];
  unitName?: string;
  priceNaira: number;
  originalPriceNaira?: number;
  discountValue?: number;
  minQuantity?: number;
  maxQuantity?: number;
  terms?: string;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AdminAccount = IAdmin;

export const adminApi = {
  getOverview: () => api.get<AdminOverviewMetrics>("/api/admin/overview"),
  getSettings: () => api.get<AdminSettings>("/api/admin/settings"),
  getProviders: (params?: AdminListParams) =>
    api.get<PaginatedResult<import("./vendorBusiness.api").VendorBusiness>>(
      `/api/admin/vendors${buildQueryString(params)}`,
    ),
  getAdmins: (params?: AdminListParams) =>
    api.get<PaginatedResult<AdminAccount>>(`/api/admin/admins${buildQueryString(params)}`),

  createAdmin: (payload: Partial<IBaseUser> & { password?: string }) =>
    api.post<AdminAccount>("/api/admin/admins", payload),

  updateAdmin: (id: string, payload: Partial<IBaseUser>) =>
    api.patch<AdminAccount>(`/api/admin/admins/${id}`, payload),

  deleteAdmin: (id: string) => api.delete<void>(`/api/admin/admins/${id}`),

  getContactMessages: (params?: AdminListParams) =>
    api.get<PaginatedResult<IContactMessage>>(
      `/api/admin/contact-messages${buildQueryString(params)}`,
    ),

  updateContactMessage: (id: string, payload: Partial<IContactMessage>) =>
    api.patch<IContactMessage>(`/api/admin/contact-messages/${id}`, payload),

  getListingRequests: (params?: AdminListParams) =>
    api.get<PaginatedResult<IListingRequest>>(
      `/api/admin/listing-requests${buildQueryString(params)}`,
    ),

  reviewListingRequest: (id: string, status: "approved" | "rejected", reviewerNote?: string) =>
    api.patch<IListingRequest>(`/api/admin/listing-requests/${id}/review`, {
      status,
      reviewerNote,
    }),
};
