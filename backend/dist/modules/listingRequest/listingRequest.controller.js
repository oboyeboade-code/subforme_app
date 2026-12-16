import { ListingRequestService } from "./listingRequest.service.js";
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
];
const pickSubmission = (body) => {
    const nested = body.payload;
    const source = nested && typeof nested === "object"
        ? nested
        : body;
    return Object.fromEntries(allowedFields
        .filter((field) => source[field] !== undefined)
        .map((field) => [field, source[field]]));
};
export const ListingRequestController = {
    async create(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const request = await ListingRequestService.createRequest(userId, pickSubmission((req.body ?? {})));
            ok(res, request, "Listing request submitted", 201);
        }
        catch (error) {
            next(error);
        }
    },
    async myRequests(req, res, next) {
        try {
            const userId = req.user?.userId;
            if (!userId)
                throw new AppError("Unauthorized", 401);
            const requests = await ListingRequestService.getUserRequests(userId);
            ok(res, requests, "Listing requests fetched");
        }
        catch (error) {
            next(error);
        }
    },
    async all(req, res, next) {
        try {
            const requests = await ListingRequestService.getAllRequests();
            ok(res, requests, "Listing requests fetched");
        }
        catch (error) {
            next(error);
        }
    },
};
//# sourceMappingURL=listingRequest.controller.js.map