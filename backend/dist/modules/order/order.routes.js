import express from "express";
import { OrderModel } from "./order.model.js";
import { protect } from "../../middleware/protect.js";
import { ok } from "../../utils/respond.js";
import { AppError } from "../../middleware/errorMiddleware.js";
const router = express.Router();
router.get("/by-ref/:ref", protect, async (req, res, next) => {
    try {
        const order = await OrderModel.findOne({
            ref: req.params.ref,
            userId: req.user.userId,
        })
            // The receipt page lists what was bought and the codes to show the vendor.
            .populate({
            path: "bookingIds",
            select: "serviceId quantity status serviceCodeIds",
            populate: [
                { path: "serviceId", select: "name" },
                { path: "serviceCodeIds", select: "auth_code serv_code status" },
            ],
        })
            .select("-needsReview -reviewReason -fulfilmentError -fulfilmentAttempts")
            .lean();
        if (!order)
            throw new AppError("Order not found", 404);
        ok(res, order, "Order fetched");
    }
    catch (e) {
        next(e);
    }
});
export default router;
//# sourceMappingURL=order.routes.js.map