import { Router } from "express";
import { authController } from "./auth.controller.js";
import { protect } from "../../middleware/protect.js";
import { limits } from "../../middleware/rateLimit.js";

const router = Router();

router.post("/register", limits.register, authController.register);
router.post("/login", limits.loginPerIp, limits.loginPerAccount, authController.login);
router.post("/demo-login", limits.demoLogin, authController.demoLogin);
router.post("/logout", authController.logout);
router.post("/forgot-password", limits.forgotPassword, authController.forgotPassword);
router.post("/reset-password", limits.resetPassword, authController.resetPassword);

router.get("/me", protect, authController.me);
router.get("/role", protect, authController.role);

export default router;
