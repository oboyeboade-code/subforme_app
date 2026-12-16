import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { VendorBusinessModel } from "./vendorBusiness.model.js";
import { ServiceModel } from "../service/service.model.js";
import { ServiceCodeModel } from "../service/serviceCode.model.js";
import { RedemptionLogModel } from "../admin/redemptionLog.model.js";
const assertVendorId = (vendorBusinessId) => {
    if (!mongoose.Types.ObjectId.isValid(vendorBusinessId)) {
        throw new AppError("Invalid vendor id", 400);
    }
};
export const VendorService = {
    async getVendorDetails(vendorBusinessId) {
        assertVendorId(vendorBusinessId);
        const vendor = await VendorBusinessModel.findById(vendorBusinessId).lean();
        if (!vendor)
            throw new AppError("Vendor not found", 404);
        return vendor;
    },
    async getVendorServices(vendorBusinessId) {
        assertVendorId(vendorBusinessId);
        return ServiceModel.find({ vendorBusinessId, isActive: true }).lean();
    },
    async getVendorOffers(vendorBusinessId) {
        // There is no Offer schema in this project. Return a stable empty list
        // instead of calling the former `{}` compatibility placeholder at runtime.
        assertVendorId(vendorBusinessId);
        return [];
    },
    async getVendorServiceCodes(vendorBusinessId) {
        assertVendorId(vendorBusinessId);
        return ServiceCodeModel.find({ vendorBusinessId })
            .populate("userId", "email role")
            .populate("serviceId", "name priceNaira image")
            .lean();
    },
    async redeemServiceCode(vendorUserId, servCode, authCode) {
        if (!mongoose.Types.ObjectId.isValid(vendorUserId)) {
            throw new AppError("Invalid vendor user id", 400);
        }
        if (!servCode?.trim() || !authCode?.trim()) {
            throw new AppError("Service and authorization codes are required", 400);
        }
        const business = await VendorBusinessModel.findOne({ ownerUserId: vendorUserId }).select("_id").lean();
        if (!business)
            throw new AppError("Vendor business not found for user", 404);
        const serviceCode = await ServiceCodeModel.findOne({
            vendorBusinessId: business._id,
            serv_code: servCode.trim().toUpperCase(),
            auth_code: authCode.trim().toUpperCase(),
            status: "active",
            isVoided: false,
        }).select("_id status redeemedAt").lean();
        if (!serviceCode)
            throw new AppError("Invalid, used, expired, or unauthorized service code", 400);
        const redeemedAt = new Date();
        const updated = await ServiceCodeModel.findOneAndUpdate({ _id: serviceCode._id, status: "active", isVoided: false }, { $set: { status: "used", redeemedAt, redeemedBy: vendorUserId } }, { returnDocument: "after", projection: { _id: 1, status: 1, redeemedAt: 1 } }).lean();
        if (!updated)
            throw new AppError("Service code was already redeemed", 409);
        await RedemptionLogModel.create({
            serviceCodeId: updated._id,
            vendorId: business._id,
            timestamp: redeemedAt,
        });
        return updated;
    },
    async getVendorFull(vendorBusinessId) {
        const [vendor, services, offers, serviceCodes] = await Promise.all([
            this.getVendorDetails(vendorBusinessId),
            this.getVendorServices(vendorBusinessId),
            this.getVendorOffers(vendorBusinessId),
            this.getVendorServiceCodes(vendorBusinessId),
        ]);
        return { vendor, services, offers, serviceCodes };
    },
    async getEarnings(vendorBusinessId) {
        assertVendorId(vendorBusinessId);
        const [services, codes] = await Promise.all([
            ServiceModel.find({ vendorBusinessId }).lean(),
            ServiceCodeModel.find({ vendorBusinessId }).lean(),
        ]);
        const perService = services.map((service) => {
            const codesForService = codes.filter((code) => code.serviceId.toString() === service._id.toString());
            const used = codesForService.filter((code) => code.status === "used").length;
            const active = codesForService.filter((code) => code.status === "active").length;
            const grossNaira = used * (service.priceNaira ?? 0);
            return {
                serviceId: service._id,
                name: service.name,
                priceNaira: service.priceNaira,
                codesIssued: codesForService.length,
                codesUsed: used,
                codesActive: active,
                grossNaira,
            };
        });
        const totals = perService.reduce((acc, service) => {
            acc.grossNaira += service.grossNaira;
            acc.codesIssued += service.codesIssued;
            acc.codesUsed += service.codesUsed;
            acc.codesActive += service.codesActive;
            return acc;
        }, { grossNaira: 0, codesIssued: 0, codesUsed: 0, codesActive: 0 });
        return { totals, perService };
    },
    async getPublicVendor(vendorBusinessId) {
        assertVendorId(vendorBusinessId);
        const [vendor, services] = await Promise.all([
            VendorBusinessModel.findOne({
                _id: vendorBusinessId,
                status: "active",
            })
                .select("businessName slug logoUrl description category address contactPhone contactEmail operatingHours")
                .lean(),
            ServiceModel.find({
                vendorBusinessId,
                isActive: true,
            })
                .select("name slug description priceNaira image category")
                .lean(),
        ]);
        if (!vendor)
            throw new AppError("Vendor not found or inactive", 404);
        return { vendor, services };
    },
};
//# sourceMappingURL=vendorBusiness.service.js.map