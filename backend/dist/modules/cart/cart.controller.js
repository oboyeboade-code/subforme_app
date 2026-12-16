import { AppError } from "../../middleware/errorMiddleware.js";
import { cartService } from "./cart.service.js";
export const cartController = {
    async get(req, res, next) {
        try {
            const cart = await cartService.get(req.user.userId);
            res.status(200).json({ status: "success", message: "Cart fetched successfully", data: { cart } });
        }
        catch (error) {
            next(error);
        }
    },
    async add(req, res, next) {
        try {
            const { serviceId, quantity } = req.body ?? {};
            if (!serviceId)
                throw new AppError("serviceId is required", 400);
            const cart = await cartService.add(req.user.userId, serviceId, quantity);
            res.status(200).json({ status: "success", message: "Added to cart", data: { cart } });
        }
        catch (error) {
            next(error);
        }
    },
    async update(req, res, next) {
        try {
            const { serviceId } = req.params;
            const { quantity } = req.body ?? {};
            if (quantity === undefined)
                throw new AppError("quantity is required", 400);
            const cart = await cartService.update(req.user.userId, serviceId, quantity);
            res.status(200).json({ status: "success", message: "Cart updated", data: { cart } });
        }
        catch (error) {
            next(error);
        }
    },
    async remove(req, res, next) {
        try {
            const { serviceId } = req.params;
            const cart = await cartService.remove(req.user.userId, serviceId);
            res.status(200).json({ status: "success", message: "Removed from cart", data: { cart } });
        }
        catch (error) {
            next(error);
        }
    },
    async clear(req, res, next) {
        try {
            const cart = await cartService.clear(req.user.userId);
            res.status(200).json({ status: "success", message: "Cart cleared", data: { cart } });
        }
        catch (error) {
            next(error);
        }
    },
};
//# sourceMappingURL=cart.controller.js.map