import crypto from "crypto";
import mongoose from "mongoose";
import { voucherService } from "../voucher/voucher.service.js";
import { OrderModel } from "../order/order.model.js";
import { ServiceModel } from "../service/service.model.js";
import { fulfilOrder } from "../order/order.fulfilment.js";
import { AppError } from "../../middleware/errorMiddleware.js";
import { ok } from "../../utils/respond.js";
// Allowed frontend callback paths for payment redirects (includes legacy /v3 path for compatibility)
const ALLOWED_CALLBACK_PATHS = new Set(["/app/paid", "/editorial/customer/paid", "/v3/app/paid"]);
const isPaymentItem = (item) => {
    if (!item || typeof item !== "object")
        return false;
    const candidate = item;
    return (typeof candidate.serviceId === "string" &&
        mongoose.Types.ObjectId.isValid(candidate.serviceId) &&
        candidate.qty !== undefined &&
        Number.isInteger(candidate.qty) &&
        candidate.qty > 0);
};
const parsePaymentItems = (value) => {
    if (!Array.isArray(value) || value.length === 0 || !value.every(isPaymentItem)) {
        throw new AppError("At least one valid payment item is required", 400);
    }
    return value;
};
const sameUser = (storedUserId, requestedUserId) => String(storedUserId) === requestedUserId;
const MAX_ITEMS_PER_ORDER = 50;
const MAX_QTY_PER_ITEM = 99;
const roundMoney = (value) => Math.round(value * 100) / 100;
/**
 * Prices the cart from the database. The browser's numbers are only used to
 * check the customer saw the same total; they never decide the charge.
 */
async function priceItems(items) {
    if (items.length > MAX_ITEMS_PER_ORDER) {
        throw new AppError(`An order can have at most ${MAX_ITEMS_PER_ORDER} items`, 400);
    }
    const ids = [...new Set(items.map((item) => item.serviceId))];
    const services = await ServiceModel.find({ _id: { $in: ids }, isActive: true })
        .select("priceNaira minQuantity maxQuantity name")
        .lean();
    const byId = new Map(services.map((service) => [String(service._id), service]));
    let subtotal = 0;
    const priced = items.map((item) => {
        const service = byId.get(item.serviceId);
        if (!service)
            throw new AppError("One of the services in your cart is no longer available", 409);
        const min = service.minQuantity ?? 1;
        const max = Math.min(service.maxQuantity ?? MAX_QTY_PER_ITEM, MAX_QTY_PER_ITEM);
        if (item.qty < min || item.qty > max) {
            throw new AppError(`Quantity for ${service.name} must be between ${min} and ${max}`, 400);
        }
        subtotal += service.priceNaira * item.qty;
        return {
            serviceId: new mongoose.Types.ObjectId(item.serviceId),
            qty: item.qty,
            unitPriceNaira: service.priceNaira,
            branch: typeof item.branch === "string" ? item.branch.slice(0, 200) : undefined,
            date: typeof item.date === "string" ? item.date.slice(0, 50) : undefined,
        };
    });
    return { items: priced, subtotal: roundMoney(subtotal) };
}
/**
 * Reconciles a successful Paystack charge with the local order. Used by both
 * verification and the signed webhook. Only orders created by initPaystack are
 * accepted, and Paystack's amount must match the total the server priced.
 */
async function markOrderPaid(reference, amountKobo, currency, expectedUserId) {
    if (!reference || !Number.isInteger(amountKobo) || amountKobo <= 0) {
        throw new AppError("Invalid payment confirmation", 400);
    }
    if (currency && currency.toUpperCase() !== "NGN") {
        throw new AppError("Unexpected payment currency", 400);
    }
    const existing = await OrderModel.findOne({ ref: reference });
    if (!existing || (expectedUserId && !sameUser(existing.userId, expectedUserId))) {
        throw new AppError("Order not found", 404);
    }
    if (existing.status === "paid") {
        // Paid earlier but codes are missing (e.g. the server stopped mid-way): finish now.
        return existing.fulfilledAt ? existing : ((await fulfilOrder(existing._id)) ?? existing);
    }
    if (Math.round(existing.total * 100) !== amountKobo) {
        throw new AppError("Payment amount does not match the order", 400);
    }
    const paidAmountNaira = amountKobo / 100;
    // A late payment for an order marked failed is still real money: accept it.
    const order = await OrderModel.findOneAndUpdate({ _id: existing._id, status: { $in: ["pending", "failed"] } }, { $set: { totalPaid: paidAmountNaira, status: "paid", paidAt: new Date() } }, { returnDocument: "after" });
    if (!order) {
        // Another request (webhook or verify) marked it paid first; it also fulfils.
        const latest = await OrderModel.findById(existing._id);
        if (!latest)
            throw new AppError("Order not found", 404);
        return latest.fulfilledAt ? latest : ((await fulfilOrder(latest._id)) ?? latest);
    }
    if (order.voucherCode) {
        const voucher = await voucherService.consumeAfterPayment(order.userId.toString(), order.voucherCode, order.ref);
        if (!voucher) {
            // The discount was already given at Paystack, so flag it for a person to resolve.
            console.error(`Voucher ${order.voucherCode} for order ${order.ref} was already used elsewhere`);
            order.needsReview = true;
            order.reviewReason = "Voucher was already used on another order";
            await order.save();
        }
    }
    return (await fulfilOrder(order._id)) ?? order;
}
/** POST /api/payments/init */
export const initPaystack = async (req, res, next) => {
    let reference;
    let voucherReserved = false;
    try {
        const userId = req.user?.userId;
        if (!userId)
            throw new AppError("Unauthorized", 401);
        const bodyRecord = (req.body ?? {});
        const email = bodyRecord.email;
        const callbackPath = bodyRecord.callbackPath;
        const voucherCode = bodyRecord.voucherCode;
        if (typeof email !== "string" || !email.trim()) {
            throw new AppError("Email is required", 400);
        }
        if (voucherCode !== undefined && voucherCode !== null && typeof voucherCode !== "string") {
            throw new AppError("Invalid voucher code", 400);
        }
        const secret = process.env.PAYSTACK_SECRET_KEY;
        if (!secret)
            throw new AppError("Paystack not configured", 500);
        const { items, subtotal } = await priceItems(parsePaymentItems(bodyRecord.items));
        if (subtotal <= 0)
            throw new AppError("Order total must be more than ₦0", 400);
        // The browser's total must match ours, so nobody is charged a surprise amount.
        const shownSubtotal = bodyRecord.cartTotal;
        if (typeof shownSubtotal === "number" && Math.abs(shownSubtotal - subtotal) > 0.01) {
            throw new AppError("Prices in your cart have changed. Please refresh and try again.", 409);
        }
        reference = `PSK-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
        let discount = 0;
        let appliedCode;
        if (typeof voucherCode === "string" && voucherCode.trim()) {
            const reservation = await voucherService.reserveForPayment(userId, voucherCode, reference, subtotal);
            voucherReserved = true;
            discount = reservation.discountApplied;
            appliedCode = reservation.code;
            const shownDiscount = bodyRecord.discountApplied;
            if (typeof shownDiscount === "number" && Math.abs(shownDiscount - discount) > 0.01) {
                throw new AppError("Your voucher discount has changed. Please re-apply it and try again.", 409);
            }
        }
        const total = Math.max(roundMoney(subtotal - discount), 0);
        const safePath = typeof callbackPath === "string" && ALLOWED_CALLBACK_PATHS.has(callbackPath)
            ? callbackPath
            : "/app/paid";
        const clientUrl = process.env.CLIENT_URL || "http://localhost:8080";
        const callbackUrl = `${clientUrl}${safePath}?ref=${encodeURIComponent(reference)}`;
        if (total === 0) {
            // The voucher covers everything. Paystack cannot charge ₦0, so the order
            // is settled here and the customer goes straight to the receipt page.
            if (!appliedCode)
                throw new AppError("Order total must be more than ₦0", 400);
            const order = await OrderModel.create({
                ref: reference,
                userId,
                bookingIds: [],
                items,
                subtotal,
                discount,
                total: 0,
                totalPaid: 0,
                // Stays pending until the voucher is actually spent, so nothing can
                // fulfil an order whose voucher was taken by another checkout.
                status: "pending",
                paidWithVoucherOnly: true,
                voucherCode: appliedCode,
                voucherDiscount: discount,
            });
            const voucher = await voucherService.consumeAfterPayment(userId, appliedCode, reference);
            if (!voucher) {
                await OrderModel.updateOne({ _id: order._id }, { $set: { status: "failed" } });
                throw new AppError("This voucher was just used elsewhere. Please try again without it.", 409);
            }
            voucherReserved = false; // spent, so the catch block must not release it
            await OrderModel.updateOne({ _id: order._id, status: "pending" }, { $set: { status: "paid", paidAt: new Date() } });
            const fulfilled = (await fulfilOrder(order._id)) ?? order;
            ok(res, {
                reference,
                paid: true,
                redirect_url: `${safePath}?ref=${encodeURIComponent(reference)}`,
                order: fulfilled,
                subtotal,
                discount,
                total: 0,
            }, "Order paid with voucher");
            return;
        }
        await OrderModel.create({
            ref: reference,
            userId,
            bookingIds: [],
            items,
            subtotal,
            discount,
            total,
            totalPaid: 0,
            status: "pending",
            voucherCode: appliedCode,
            voucherDiscount: discount,
        });
        const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${secret}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email: email.trim(),
                amount: Math.round(total * 100),
                currency: "NGN",
                reference,
                callback_url: callbackUrl,
                // For display in the Paystack dashboard only; never read back as truth.
                metadata: { userId, orderRef: reference },
            }),
        });
        const payload = await paystackRes.json().catch(() => ({}));
        const response = payload;
        if (!paystackRes.ok || !response.status || !response.data?.authorization_url) {
            await OrderModel.updateOne({ ref: reference, status: "pending" }, { $set: { status: "failed" } });
            throw new AppError(response.message || "Paystack init failed", 502);
        }
        ok(res, {
            reference,
            authorization_url: response.data.authorization_url,
            access_code: response.data.access_code,
            subtotal,
            discount,
            total,
        }, "Paystack init successful");
    }
    catch (error) {
        if (voucherReserved && reference) {
            await voucherService.releaseReservation(reference).catch((releaseError) => {
                console.error("Voucher release failed:", releaseError);
            });
        }
        next(error);
    }
};
/** GET /api/payments/verify/:reference */
export const verifyPaystack = async (req, res, next) => {
    try {
        const userId = req.user?.userId;
        if (!userId)
            throw new AppError("Unauthorized", 401);
        const { reference } = req.params;
        if (!reference || Array.isArray(reference)) {
            throw new AppError("Invalid reference", 400);
        }
        const existing = await OrderModel.findOne({ ref: reference });
        if (existing && !sameUser(existing.userId, userId)) {
            throw new AppError("Order not found", 404);
        }
        if (existing?.status === "paid") {
            // Reopening the receipt also finishes an order whose codes were never issued.
            const order = existing.fulfilledAt ? existing : ((await fulfilOrder(existing._id)) ?? existing);
            ok(res, order, "Already verified");
            return;
        }
        const secret = process.env.PAYSTACK_SECRET_KEY;
        if (!secret)
            throw new AppError("Paystack not configured", 500);
        const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${secret}` } });
        const payload = await response.json();
        const data = payload.data;
        if (!response.ok || !data) {
            throw new AppError(payload.message || "Verification failed", 502);
        }
        if (data.status !== "success") {
            ok(res, { status: data.status }, "Payment not successful");
            return;
        }
        if (data.reference && data.reference !== reference) {
            throw new AppError("Payment reference mismatch", 400);
        }
        const order = await markOrderPaid(reference, data.amount ?? 0, data.currency, userId);
        ok(res, order, "Payment verified");
    }
    catch (error) {
        next(error);
    }
};
/** POST /api/webhooks/paystack */
export const paystackWebhook = async (req, res) => {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret || !Buffer.isBuffer(req.body)) {
        res.sendStatus(500);
        return;
    }
    const signature = req.headers["x-paystack-signature"];
    const signatureValue = Array.isArray(signature) ? signature[0] : signature;
    if (!signatureValue || !/^[a-f0-9]{128}$/i.test(signatureValue)) {
        res.sendStatus(401);
        return;
    }
    const expected = crypto.createHmac("sha512", secret).update(req.body).digest("hex");
    const expectedBuffer = Buffer.from(expected, "utf8");
    const receivedBuffer = Buffer.from(signatureValue, "utf8");
    if (expectedBuffer.length !== receivedBuffer.length ||
        !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
        console.warn("Invalid Paystack signature");
        res.sendStatus(401);
        return;
    }
    let event;
    try {
        event = JSON.parse(req.body.toString("utf8"));
    }
    catch {
        res.sendStatus(400);
        return;
    }
    if (event.event === "charge.success" && event.data?.reference) {
        try {
            await markOrderPaid(event.data.reference, event.data.amount ?? 0, event.data.currency);
        }
        catch (error) {
            // Answer 200 for charges we will never accept, so Paystack stops retrying.
            // Anything else (e.g. the database is down) returns 500 so Paystack retries.
            if (error instanceof AppError && error.statusCode < 500) {
                console.error(`Paystack webhook rejected ${event.data.reference}: ${error.message}`);
            }
            else {
                throw error;
            }
        }
    }
    res.sendStatus(200);
};
//# sourceMappingURL=payment.controller.js.map