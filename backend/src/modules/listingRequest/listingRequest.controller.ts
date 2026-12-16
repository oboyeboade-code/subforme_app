import { Request, Response, NextFunction } from "express";
import { ListingRequestService, ListingRequestInput } from "./listingRequest.service.js";
import { ok } from "../../utils/respond.js";
import { AppError } from "../../middleware/errorMiddleware.js";

const allowedFields = [
  "businessName",
  "contactName",
  "email",
  "phone",
  "website",
  "address",
  "serviceName",
  "category",
  "pricing",
  "estCodesPerMonth",
  "operatingHours",
  "description",
  "redemptionInstructions",
  "payoutMethod",
  "payoutName",
  "bankName",
  "accountNumber",
  "mobileNumber",
  "walletAddress",
  "platformFee",
  "termsAccepted",
  "uiVersion",
] as const;

const pickSubmission = (body: Record<string, unknown>): ListingRequestInput => {
  const nested = body.payload;
  const source =
    nested && typeof nested === "object"
      ? (nested as Record<string, unknown>)
      : body;

  return Object.fromEntries(
    allowedFields
      .filter((field) => source[field] !== undefined)
      .map((field) => [field, source[field]])
  ) as ListingRequestInput;
};

export const ListingRequestController = {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) throw new AppError("Unauthorized", 401);
      const request = await ListingRequestService.createRequest(
        userId,
        pickSubmission((req.body ?? {}) as Record<string, unknown>)
      );
      ok(res, request, "Listing request submitted", 201);
    } catch (error) {
      next(error);
    }
  },

  async myRequests(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) throw new AppError("Unauthorized", 401);
      const requests = await ListingRequestService.getUserRequests(userId);
      ok(res, requests, "Listing requests fetched");
    } catch (error) {
      next(error);
    }
  },

  async all(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const requests = await ListingRequestService.getAllRequests();
      ok(res, requests, "Listing requests fetched");
    } catch (error) {
      next(error);
    }
  },
};
