import { api, type ApiResponse } from "./client";

export interface CreateListingRequestPayload {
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
  payoutMethod?: "bank" | "mobile" | "wallet";
  payoutName?: string;
  bankName?: string;
  accountNumber?: string;
  mobileNumber?: string;
  walletAddress?: string;
  termsAccepted: boolean;
  uiVersion?: string;
}

export interface ListingRequestDoc extends CreateListingRequestPayload {
  _id: string;
  userId: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export const listingRequestApi = {
  create(payload: CreateListingRequestPayload): Promise<ApiResponse<ListingRequestDoc>> {
    return api.post<ListingRequestDoc>("/api/listing-requests", payload);
  },
  getMyRequests(): Promise<ApiResponse<ListingRequestDoc[]>> {
    return api.get<ListingRequestDoc[]>("/api/listing-requests/me");
  },
};
