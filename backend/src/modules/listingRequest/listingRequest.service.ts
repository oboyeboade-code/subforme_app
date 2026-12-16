import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { ListingRequestModel, IListingRequest } from "./listingRequest.model.js";

export type ListingRequestInput = Omit<
  Partial<IListingRequest>,
  "_id" | "userId" | "status" | "reviewedBy" | "reviewedAt" | "createdAt" | "updatedAt"
>;

const requiredFields = [
  "businessName",
  "contactName",
  "email",
  "phone",
  "serviceName",
  "category",
  "pricing",
] as const;

const assertObjectId = (value: string): void => {
  if (!mongoose.Types.ObjectId.isValid(value)) throw new AppError("Invalid user id", 400);
};

const assertSubmission = (data: ListingRequestInput): void => {
  for (const field of requiredFields) {
    if (typeof data[field] !== "string" || !data[field]?.trim()) {
      throw new AppError(`${field} is required`, 400);
    }
  }
  if (data.termsAccepted !== true) {
    throw new AppError("Terms must be accepted", 400);
  }
  if (data.estCodesPerMonth !== undefined && (!Number.isFinite(data.estCodesPerMonth) || data.estCodesPerMonth < 0)) {
    throw new AppError("Invalid estimated monthly codes", 400);
  }
};

export const ListingRequestService = {
  async createRequest(userId: string, data: ListingRequestInput): Promise<IListingRequest> {
    assertObjectId(userId);
    assertSubmission(data);
    return ListingRequestModel.create({
      userId,
      ...data,
      status: "pending",
    });
  },

  async getAllRequests(): Promise<IListingRequest[]> {
    return ListingRequestModel.find()
      .populate("userId", "email role")
      .sort({ createdAt: -1 });
  },

  async getUserRequests(userId: string): Promise<IListingRequest[]> {
    assertObjectId(userId);
    return ListingRequestModel.find({ userId }).sort({ createdAt: -1 });
  },
};
