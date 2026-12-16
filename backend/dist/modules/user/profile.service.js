import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { ProfileModel } from "./profile.model.js";
export const profileService = {
    async get(userId, fields) {
        if (!mongoose.Types.ObjectId.isValid(userId))
            throw new AppError("Invalid user id", 400);
        return ProfileModel.findById(userId)
            .select(fields || "")
            .lean();
    },
    async update(userId, data) {
        if (!mongoose.Types.ObjectId.isValid(userId))
            throw new AppError("Invalid user id", 400);
        if (Object.keys(data).length === 0)
            throw new AppError("No profile changes supplied", 400);
        return ProfileModel.findByIdAndUpdate(userId, { $set: data }, {
            returnDocument: "after",
            runValidators: true,
            lean: true,
        });
    },
};
//# sourceMappingURL=profile.service.js.map