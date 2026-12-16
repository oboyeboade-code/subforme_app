export type PopulatedRef<T> = string | T | null | undefined;

export interface PopulatedVendorBusiness {
  _id: string;
  businessName?: string;
  email?: string;
  phone?: string;
  category?: string;
  city?: string;
  state?: string;
  bannerUrl?: string;
  description?: string;
}

export type VendorBusinessRef = PopulatedRef<PopulatedVendorBusiness>;

export function getVendorBusinessName(
  vendor: VendorBusinessRef,
  fallback = "Unknown Vendor",
): string {
  if (vendor && typeof vendor === "object" && "businessName" in vendor && vendor.businessName) {
    return vendor.businessName;
  }
  return fallback;
}
import {
  ApiResponse,
  buildQueryString,
  type AdminListParams,
  type PaginatedResult,
} from "./client";
import { api } from "./client";
import { type AdminService } from "./admin.api";

export interface IService {
  _id: string;
  vendorBusinessId: VendorBusinessRef;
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

export type UserRef =
  | string
  | {
      _id: string;
      email: string;
    };

export type IdRef = string | { _id: string; name?: string };

export interface IServiceCode {
  _id: string;
  userId: UserRef;
  vendorBusinessId: string;
  serviceId: IdRef;
  orderId?: string;
  auth_code: string;
  serv_code: string;
  purchasePrice?: number;
  status: "active" | "used" | "expired" | "voided";
  issuedAt: string;
  expiresAt?: string;
  redeemedAt?: string;
  redeemedBy?: string;
  isVoided?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Service = IService;

export type ServiceCode = IServiceCode;

/** One row from GET /api/subscriptions (a flattened service code). */
export interface CustomerSubscription {
  _id: string;
  auth_code?: string;
  serv_code?: string;
  status?: IServiceCode["status"];
  expiresAt?: string | null;
  serviceName: string;
  serviceId: string | null;
}

export const serviceApi = {
  listServices(): Promise<ApiResponse<{ services: Service[] }>> {
    return api.get<{ services: Service[] }>("/api/services");
  },

  getSubscriptions(): Promise<ApiResponse<{ subscriptions: CustomerSubscription[] }>> {
    return api.get<{ subscriptions: CustomerSubscription[] }>("/api/subscriptions");
  },

  getAllServicesAdmin(
    params?: AdminListParams,
  ): Promise<ApiResponse<PaginatedResult<AdminService>>> {
    return api.get<PaginatedResult<AdminService>>(`/api/admin/services${buildQueryString(params)}`);
  },

  createService(
    payload: Partial<Omit<IService, "vendorBusinessId">> & { vendorBusinessId?: string },
  ): Promise<ApiResponse<Service>> {
    return api.post<Service>("/api/admin/services", payload);
  },

  updateService(id: string, payload: Partial<IService>): Promise<ApiResponse<Service>> {
    return api.patch<Service>(`/api/admin/services/${id}`, payload);
  },

  deleteService(id: string): Promise<ApiResponse<void>> {
    return api.delete<void>(`/api/admin/services/${id}`);
  },

  getServiceCodes(params?: AdminListParams): Promise<ApiResponse<PaginatedResult<ServiceCode>>> {
    return api.get<PaginatedResult<ServiceCode>>(`/api/admin/codes${buildQueryString(params)}`);
  },

  refreshServiceCodes(): Promise<ApiResponse<void>> {
    return api.post<void>("/api/admin/codes/refresh");
  },
};
