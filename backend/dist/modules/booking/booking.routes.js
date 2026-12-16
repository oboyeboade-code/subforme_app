import { Router } from "express";
import { BookingController } from "../booking/booking.controller.js";
import { limits } from "../../middleware/rateLimit.js";
const router = Router();
router.post("/", limits.booking, BookingController.create);
router.get("/me", BookingController.myBookings);
router.patch("/:id/confirm", BookingController.confirm);
router.patch("/:id/complete", BookingController.complete);
router.patch("/:id/cancel", BookingController.cancel);
export default router;
//# sourceMappingURL=booking.routes.js.map