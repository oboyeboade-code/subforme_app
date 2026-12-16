import { ApiResponse, buildQueryString, type AdminListParams, type PaginatedResult } from "./client";
import { api } from "./client";
import { IService, IServiceCode } from "./service.api";
import type { AppCategory } from "./home.api";

export interface IVendorBusiness {
  _id: string;
  ownerUserId: string;
  serviceIds?: string[];
  businessName: string;
  slug: string;
  logoUrl?: string;
  description?: string;
  category: string;
  address?: string;
  contactPhone?: string;
  contactEmail?: string;
  operatingHours?: string;
  bankAccountDetails?: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  };
  status: "pending" | "active" | "suspended";
  createdAt: string;
  updatedAt: string;
}

export type VendorBusiness = IVendorBusiness;

export type AdminVendorDetail = {
  vendor: VendorBusiness | null;
  services: VendorServiceDoc[];
  serviceCodes: VendorServiceCode[];
};

export type VendorUIStatus = "active" | "paused" | "pending";

export interface Provider {
  /** Same as id; the admin list hook keys rows by _id. */
  _id: string;
  id: string;                     
  name: string;                   
  category: string;     
  state: string;                  
  country: string;                
  services: number;               
  status: VendorUIStatus;         
}

export type VendorServiceDoc = IService;

export type VendorServiceCode = IServiceCode & {
  serviceId: { _id: string; name: string; priceNaira: number; image: string } | null;
  userId: { _id: string; email: string; role: string } | null;
};

export type VendorMe = {
  vendor: VendorBusiness;
  services: VendorServiceDoc[];
  offers: unknown[];
  serviceCodes: VendorServiceCode[];
};

export type VendorEarnings = {
  totals: { grossNaira: number; codesIssued: number; codesUsed: number; codesActive: number };
  perService: Array<{
    serviceId: string;
    name: string;
    priceNaira: number;
    codesIssued: number;
    codesUsed: number;
    codesActive: number;
    grossNaira: number;
  }>;
};

export type PublicVendorDetail = {
  vendor: {
    _id: string;
    businessName: string;
    slug: string;
    logoUrl?: string;
    description?: string;
    category: string;
    address?: string;
    contactPhone?: string;
    contactEmail?: string;
    operatingHours?: string;
  } | null;
  services: Array<{
    _id: string;
    name: string;
    slug: string;
    description?: string;
    priceNaira: number;
    image?: string;
    category: string;
  }>;
};

export const vendorBusinessApi = {
  getPublicVendor(id: string): Promise<ApiResponse<PublicVendorDetail>> {
    return api.get<PublicVendorDetail>(`/api/vendors/${id}`);
  },

  getVendors(params?: AdminListParams): Promise<ApiResponse<PaginatedResult<VendorBusiness>>> {
    return api.get<PaginatedResult<VendorBusiness>>(`/api/admin/vendors${buildQueryString(params)}`);
  },

  getVendorById(id: string): Promise<ApiResponse<AdminVendorDetail>> {
    return api.get<AdminVendorDetail>(`/api/admin/vendors/${id}`);
  },

  createVendor(payload: Partial<Omit<IVendorBusiness, "ownerUserId">> & { ownerUserId?: string }): Promise<ApiResponse<VendorBusiness>> {
    return api.post<VendorBusiness>("/api/admin/providers", payload);
  },

  updateVendor(id: string, payload: Partial<IVendorBusiness>): Promise<ApiResponse<VendorBusiness>> {
    return api.patch<VendorBusiness>(`/api/admin/providers/${id}`, payload);
  },

  deleteVendor(id: string): Promise<ApiResponse<void>> {
    return api.delete<void>(`/api/admin/providers/${id}`);
  },

  getVendorMe(): Promise<ApiResponse<VendorMe>> {
    return api.get<VendorMe>(`/api/vendor/me`);
  },

  getVendorEarnings(): Promise<ApiResponse<VendorEarnings>> {
    return api.get<VendorEarnings>(`/api/vendor/me/earnings`);
  },

  redeemServiceCode(servCode: string, authCode: string): Promise<ApiResponse<VendorServiceCode>> {
    return api.post<VendorServiceCode>(`/api/vendor/me/redeem`, { servCode, authCode });
  },
};
