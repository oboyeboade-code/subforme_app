import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { ServiceModel } from "./service.model.js";
import { ServiceCodeModel } from "./serviceCode.model.js";
import { VendorBusinessModel } from "../vendorBusiness/vendorBusiness.model.js";
const assertServiceId = (serviceId) => {
    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
        throw new AppError("Invalid service id", 400);
    }
};
const assertServiceAccess = async (serviceId, userId, role) => {
    assertServiceId(serviceId);
    if (role === "admin" || role === "super-admin")
        return;
    const service = await ServiceModel.findById(serviceId)
        .select("vendorBusinessId")
        .lean();
    if (!service)
        throw new AppError("Service not found", 404);
    const business = await VendorBusinessModel.exists({
        _id: service.vendorBusinessId,
        ownerUserId: userId,
    });
    if (!business)
        throw new AppError("You do not have access to this service", 403);
};
export const serviceService = {
    allServices: async () => {
        const services = await ServiceModel.find({ isActive: true })
            .populate({
            path: "vendorBusinessId",
            select: "businessName",
            model: "VendorBusiness",
        })
            .sort({ createdAt: -1 })
            .lean();
        return services;
    },
    serviceCodeCounts: async (serviceId, userId, role) => {
        await assertServiceAccess(serviceId, userId, role);
        const [active, total] = await Promise.all([
            ServiceCodeModel.countDocuments({
                serviceId,
                status: "active",
                isVoided: false,
            }),
            ServiceCodeModel.countDocuments({ serviceId }),
        ]);
        return { active, total };
    },
    listServiceCodes: async (serviceId, userId, role) => {
        await assertServiceAccess(serviceId, userId, role);
        return ServiceCodeModel.find({ serviceId })
            .select("_id userId vendorBusinessId serviceId orderId auth_code serv_code purchasePrice status issuedAt expiresAt redeemedAt redeemedBy isVoided createdAt updatedAt")
            .populate("userId", "_id email phone")
            .sort({ createdAt: -1 })
            .lean();
    },
};
//# sourceMappingURL=service.service.js.map