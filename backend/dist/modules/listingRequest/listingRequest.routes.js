import { Router } from "express";
import { ListingRequestController } from "../listingRequest/listingRequest.controller.js";
import { limits } from "../../middleware/rateLimit.js";
const router = Router();
// user submits request
router.post("/", limits.listingRequest, ListingRequestController.create);
// user sees own requests
router.get("/me", ListingRequestController.myRequests);
// admin sees all requests
router.get("/all", ListingRequestController.all);
export default router;
//# sourceMappingURL=listingRequest.routes.js.map