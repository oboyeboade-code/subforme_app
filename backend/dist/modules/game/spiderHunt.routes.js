import { Router } from "express";
import { spiderHuntController } from "./spiderHunt.controller.js";
import { limits } from "../../middleware/rateLimit.js";
const router = Router();
router.post("/spider-hunt/play", limits.gamePlay, spiderHuntController.play);
router.post("/spider-hunt/start", limits.gameStart, spiderHuntController.start);
router.post("/spider-hunt/cashout", limits.gameCashout, spiderHuntController.cashout);
export default router;
//# sourceMappingURL=spiderHunt.routes.js.map