import { BookingService } from "./booking.service.js";
import { ok } from "../../utils/respond.js";
import { AppError } from "../../middleware/errorMiddleware.js";
const getActor = (req) => {
    if (!req.user)
        throw new AppError("Unauthorized", 401);
    return { userId: req.user.userId, role: req.user.role };
};
const getBookingId = (req) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id)
        throw new AppError("Booking id is required", 400);
    return id;
};
export const BookingController = {
    async create(req, res, next) {
        try {
            const actor = getActor(req);
            const body = req.body ?? {};
            // vendorId, price, orderId and serviceCodeIds from the browser are ignored:
            // the service decides vendor and price, and only paid orders get codes.
            const booking = await BookingService.create({
                userId: actor.userId,
                serviceId: typeof body.serviceId === "string" ? body.serviceId : "",
                quantity: body.quantity === undefined ? undefined : Number(body.quantity),
                bookedAt: body.bookedAt ? new Date(body.bookedAt) : undefined,
                branch: typeof body.branch === "string" ? body.branch : undefined,
            });
            ok(res, booking, "Booking created", 201);
        }
        catch (error) {
            next(error);
        }
    },
    async myBookings(req, res, next) {
        try {
            const actor = getActor(req);
            const { limit, cursor, status } = req.query;
            const result = await BookingService.findByActor(actor, {
                limit: limit !== undefined ? Number(limit) : undefined,
                cursor: typeof cursor === "string" ? cursor : undefined,
                status: typeof status === "string" ? status : undefined,
            });
            ok(res, result, "Bookings fetched");
        }
        catch (error) {
            next(error);
        }
    },
    async confirm(req, res, next) {
        try {
            const updated = await BookingService.confirm(getBookingId(req), getActor(req));
            ok(res, updated, "Booking confirmed");
        }
        catch (error) {
            next(error);
        }
    },
    async complete(req, res, next) {
        try {
            const updated = await BookingService.complete(getBookingId(req), getActor(req));
            ok(res, updated, "Booking completed");
        }
        catch (error) {
            next(error);
        }
    },
    async cancel(req, res, next) {
        try {
            const updated = await BookingService.cancel(getBookingId(req), getActor(req));
            ok(res, updated, "Booking cancelled");
        }
        catch (error) {
            next(error);
        }
    },
};
//# sourceMappingURL=booking.controller.js.map