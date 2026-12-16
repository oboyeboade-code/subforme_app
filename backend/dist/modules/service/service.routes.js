import { Router } from "express";
import { protect } from "../../middleware/protect.js";
import { authorize } from "../../middleware/authorize.js";
import { serviceController } from "./service.controller.js";
import { limits } from "../../middleware/rateLimit.js";
const router = Router();
router.post("/code/validate", protect, authorize("customer"), limits.serviceCodeCheck, serviceController.validateServiceCode);
router.get("/:serviceId/codes/counts", protect, authorize("admin", "super-admin", "vendor"), serviceController.serviceCodeCounts);
router.get("/:serviceId/codes", protect, authorize("admin", "super-admin", "vendor"), serviceController.listServiceCodes);
router.get("/", serviceController.allServices);
export default router;
//# sourceMappingURL=service.routes.js.map