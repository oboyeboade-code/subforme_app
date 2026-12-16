import { Router } from "express";
import { voucherController } from "./voucher.controller.js";
import { protect } from "../../middleware/protect.js";
import { limits } from "../../middleware/rateLimit.js";
const router = Router();
router.get("/", protect, voucherController.listUserVouchers);
router.get("/market", protect, voucherController.getMarketplaceVouchers);
router.post("/buy", protect, limits.voucherBuy, voucherController.buyWithCoins);
router.post("/validate", protect, limits.voucherValidate, voucherController.validateForCheckout);
export default router;
//# sourceMappingURL=voucher.routes.js.map