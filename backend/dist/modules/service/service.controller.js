import { AppError } from "../../middleware/errorMiddleware.js";
import { serviceService } from "./service.service.js";
import { serviceCodeService } from "./serviceCode.service.js";
const firstParam = (value) => Array.isArray(value) ? value[0] ?? "" : value ?? "";
export const serviceController = {
    allServices: async (_req, res, next) => {
        try {
            const servicesData = await serviceService.allServices();
            res.status(200).json({
                status: "success",
                message: "Services fetched successfully",
                data: { services: servicesData },
            });
        }
        catch (error) {
            next(error);
        }
    },
    validateServiceCode: async (req, res, next) => {
        try {
            if (!req.user)
                throw new AppError("Not authorized", 401);
            const data = await serviceCodeService.validateForCustomer(req.user.userId, req.body?.authCode, req.body?.servCode);
            res.status(200).json({
                status: "success",
                message: "Service code validation completed",
                data,
            });
        }
        catch (error) {
            next(error);
        }
    },
    serviceCodeCounts: async (req, res, next) => {
        try {
            if (!req.user)
                throw new AppError("Not authorized", 401);
            const data = await serviceService.serviceCodeCounts(firstParam(req.params.serviceId), req.user.userId, req.user.role);
            res.status(200).json({
                status: "success",
                message: "Service code counts fetched successfully",
                data,
            });
        }
        catch (error) {
            next(error);
        }
    },
    listServiceCodes: async (req, res, next) => {
        try {
            if (!req.user)
                throw new AppError("Not authorized", 401);
            const codes = await serviceService.listServiceCodes(firstParam(req.params.serviceId), req.user.userId, req.user.role);
            res.status(200).json({
                status: "success",
                message: "Service codes fetched successfully",
                data: { codes },
            });
        }
        catch (error) {
            next(error);
        }
    },
};
//# sourceMappingURL=service.controller.js.map