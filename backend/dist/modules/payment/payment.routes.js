import express from "express";
import { initPaystack, verifyPaystack } from "../payment/payment.controller.js";
import { protect } from "../../middleware/protect.js";
import { limits } from "../../middleware/rateLimit.js";
// Mounted at /api/payments — paths here are relative to that prefix.
const router = express.Router();
router.post("/init", protect, limits.paymentInit, initPaystack);
router.get("/verify/:reference", protect, limits.paymentVerify, verifyPaystack);
export default router;
//# sourceMappingURL=payment.routes.js.map