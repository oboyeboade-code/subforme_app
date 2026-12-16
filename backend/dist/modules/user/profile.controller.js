import { profileService } from "./profile.service.js";
import { AppError } from "../../middleware/errorMiddleware.js";
const allowedFields = [
    "name",
    "avatarUrl",
    "notificationsEnabled",
    "emailReceipts",
    "uiVersion",
    "email",
];
export const profileController = {
    async get(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            throw new AppError("Unauthorized", 401);
        const profile = await profileService.get(userId);
        if (!profile)
            throw new AppError("Profile not found", 404);
        return res.json({
            status: "success",
            message: "Profile fetched successfully",
            data: profile,
        });
    },
    async update(req, res) {
        const userId = req.user?.userId;
        if (!userId)
            throw new AppError("Unauthorized", 401);
        const body = req.body ?? {};
        const updateData = {};
        for (const key of allowedFields) {
            if (body[key] !== undefined)
                updateData[key] = body[key];
        }
        if (typeof updateData.name !== "undefined" &&
            (typeof updateData.name !== "string" || !updateData.name.trim())) {
            throw new AppError("Name must be a non-empty string", 400);
        }
        if (typeof updateData.email !== "undefined" &&
            (typeof updateData.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updateData.email))) {
            throw new AppError("Invalid email", 400);
        }
        if (typeof updateData.notificationsEnabled !== "undefined" &&
            typeof updateData.notificationsEnabled !== "boolean") {
            throw new AppError("notificationsEnabled must be boolean", 400);
        }
        if (typeof updateData.emailReceipts !== "undefined" &&
            typeof updateData.emailReceipts !== "boolean") {
            throw new AppError("emailReceipts must be boolean", 400);
        }
        if (typeof updateData.uiVersion !== "undefined" &&
            updateData.uiVersion !== "editorial" && updateData.uiVersion !== "modern") {
            throw new AppError("Invalid UI version", 400);
        }
        const profile = await profileService.update(userId, updateData);
        if (!profile)
            throw new AppError("Profile not found", 404);
        return res.json({
            status: "success",
            message: "Profile updated successfully",
            data: profile,
        });
    },
};
//# sourceMappingURL=profile.controller.js.map