import { api, type ApiResponse } from "./client";

export type CodeCountsResponse = {
  active: number;
  total: number;
};

export type ServiceCodeValidationResponse = {
  valid: boolean;
  status: "active" | "used" | "expired" | "voided";
  serviceId: string | null;
  serviceName: string | null;
  expiresAt: string | null;
};

export type ServiceCode = {
  _id: string;
  userId: string | { _id: string; email?: string; phone?: string };
  vendorBusinessId: string;
  serviceId: string;
  orderId?: string;
  auth_code: string;
  serv_code: string;
  purchasePrice?: number;
  status: "active" | "used" | "expired" | "voided";
  issuedAt: string;
  expiresAt?: string | null;
  redeemedAt?: string;
  redeemedBy?: string;
  isVoided: boolean;
  createdAt: string;
  updatedAt: string;
};

export const codeApi = {
  validate(
    authCode: string,
    servCode: string,
  ): Promise<ApiResponse<ServiceCodeValidationResponse>> {
    return api.post<ServiceCodeValidationResponse>("/api/services/code/validate", {
      authCode,
      servCode,
    });
  },

  getCounts(serviceId: string): Promise<ApiResponse<CodeCountsResponse>> {
    return api.get<CodeCountsResponse>(`/api/services/${serviceId}/codes/counts`);
  },

  listCodes(serviceId: string): Promise<ApiResponse<{ codes: ServiceCode[] }>> {
    return api.get<{ codes: ServiceCode[] }>(`/api/services/${serviceId}/codes`);
  },
};
