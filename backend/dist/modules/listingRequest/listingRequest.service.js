import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { ListingRequestModel } from "./listingRequest.model.js";
const requiredFields = [
    "businessName",
    "contactName",
    "email",
    "phone",
    "serviceName",
    "category",
    "pricing",
];
const assertObjectId = (value) => {
    if (!mongoose.Types.ObjectId.isValid(value))
        throw new AppError("Invalid user id", 400);
};
const assertSubmission = (data) => {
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
    async createRequest(userId, data) {
        assertObjectId(userId);
        assertSubmission(data);
        return ListingRequestModel.create({
            userId,
            ...data,
            status: "pending",
        });
    },
    async getAllRequests() {
        return ListingRequestModel.find()
            .populate("userId", "email role")
            .sort({ createdAt: -1 });
    },
    async getUserRequests(userId) {
        assertObjectId(userId);
        return ListingRequestModel.find({ userId }).sort({ createdAt: -1 });
    },
};
//# sourceMappingURL=listingRequest.service.js.map