import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { BookingModel } from "./booking.model.js";
import { ServiceModel } from "../service/service.model.js";
import { VendorBusinessModel } from "../vendorBusiness/vendorBusiness.model.js";
const assertObjectId = (value, label) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
        throw new AppError(`Invalid ${label}`, 400);
    }
};
const assertActor = (actor) => {
    assertObjectId(actor.userId, "user id");
};
const canManageAsAdmin = (actor) => actor.role === "admin" || actor.role === "super-admin";
/**
 * Which bookings an actor may see or change. Bookings store the vendor
 * *business* id, so a vendor user is matched through the businesses they own.
 */
const actorFilter = async (actor) => {
    if (canManageAsAdmin(actor))
        return {};
    if (actor.role === "vendor") {
        const businesses = await VendorBusinessModel.find({ ownerUserId: actor.userId }).select("_id").lean();
        return { vendorId: { $in: businesses.map((business) => business._id) } };
    }
    return { userId: actor.userId };
};
const updateStatus = async (bookingId, actor, from, to, timestampField) => {
    assertObjectId(bookingId, "booking id");
    assertActor(actor);
    const update = { status: to };
    if (timestampField)
        update[timestampField] = new Date();
    const booking = await BookingModel.findOneAndUpdate({
        _id: bookingId,
        status: { $in: from },
        ...(await actorFilter(actor)),
    }, { $set: update }, { returnDocument: "after" });
    if (!booking)
        throw new AppError("Booking not found or action not permitted", 404);
    return booking;
};
export const BookingService = {
    async create(data) {
        assertObjectId(data.userId, "user id");
        assertObjectId(data.serviceId, "service id");
        const quantity = data.quantity ?? 1;
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
            throw new AppError("Quantity must be a whole number between 1 and 99", 400);
        }
        if (data.bookedAt && Number.isNaN(data.bookedAt.getTime())) {
            throw new AppError("Invalid booking date", 400);
        }
        const service = await ServiceModel.findOne({ _id: data.serviceId, isActive: true })
            .select("vendorBusinessId priceNaira")
            .lean();
        if (!service)
            throw new AppError("Service not found or no longer available", 404);
        return BookingModel.create({
            userId: data.userId,
            vendorId: service.vendorBusinessId,
            serviceId: service._id,
            quantity,
            totalPriceNaira: Math.round(service.priceNaira * quantity * 100) / 100,
            bookedAt: data.bookedAt,
            branch: data.branch?.slice(0, 200),
        });
    },
    async findByUser(userId) {
        assertObjectId(userId, "user id");
        return BookingModel.find({ userId })
            .populate("serviceId")
            .populate("vendorId")
            .populate("orderId")
            .sort({ bookedAt: -1 });
    },
    async findByActor(actor, options) {
        assertActor(actor);
        const filter = { ...(await actorFilter(actor)) };
        const validStatuses = ["pending", "confirmed", "cancelled", "no_show", "completed"];
        if (options?.status && validStatuses.includes(options.status)) {
            filter.status = options.status;
        }
        if (options?.cursor) {
            let decoded = options.cursor;
            if (!decoded.includes("_")) {
                try {
                    decoded = Buffer.from(decoded, "base64url").toString("utf-8");
                }
                catch {
                    // ignore decode failure
                }
            }
            const separatorIndex = decoded.lastIndexOf("_");
            if (separatorIndex !== -1) {
                const dateStr = decoded.slice(0, separatorIndex);
                const idStr = decoded.slice(separatorIndex + 1);
                const cursorDate = new Date(dateStr);
                if (!isNaN(cursorDate.getTime()) && mongoose.Types.ObjectId.isValid(idStr)) {
                    const cursorId = new mongoose.Types.ObjectId(idStr);
                    filter.$or = [
                        { bookedAt: { $lt: cursorDate } },
                        { bookedAt: cursorDate, _id: { $lt: cursorId } },
                    ];
                }
            }
        }
        const limit = Math.min(Math.max(Number(options?.limit) || 10, 1), 50);
        const items = await BookingModel.find(filter)
            .populate("serviceId")
            .populate("vendorId")
            .populate("orderId")
            .sort({ bookedAt: -1, _id: -1 })
            .limit(limit + 1)
            .lean();
        const hasMore = items.length > limit;
        const bookings = (hasMore ? items.slice(0, limit) : items);
        let nextCursor = null;
        if (hasMore && bookings.length > 0) {
            const last = bookings[bookings.length - 1];
            const rawDate = last.bookedAt || last.createdAt || new Date();
            const bookedDate = rawDate instanceof Date
                ? rawDate.toISOString()
                : new Date(rawDate).toISOString();
            const rawCursor = `${bookedDate}_${last._id.toString()}`;
            nextCursor = Buffer.from(rawCursor, "utf-8").toString("base64url");
        }
        return {
            bookings,
            pagination: {
                nextCursor,
                hasMore,
            },
        };
    },
    async confirm(bookingId, actor) {
        if (actor.role !== "vendor" && !canManageAsAdmin(actor)) {
            throw new AppError("Only the assigned vendor or an administrator can confirm a booking", 403);
        }
        return updateStatus(bookingId, actor, ["pending"], "confirmed", "confirmedAt");
    },
    async complete(bookingId, actor) {
        if (actor.role !== "vendor" && !canManageAsAdmin(actor)) {
            throw new AppError("Only the assigned vendor or an administrator can complete a booking", 403);
        }
        return updateStatus(bookingId, actor, ["confirmed"], "completed", "completedAt");
    },
    async cancel(bookingId, actor) {
        return updateStatus(bookingId, actor, ["pending", "confirmed"], "cancelled");
    },
};
//# sourceMappingURL=booking.service.js.map