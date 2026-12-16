import mongoose from "mongoose";
import crypto from "crypto";
import { AppError } from "../../middleware/errorMiddleware.js";
import { VoucherModel } from "./voucher.model.js";
import { coinService } from "../coin/coin.service.js";
/**
 * A checkout holds a voucher while the customer is on the Paystack page. If the
 * payment is abandoned, the hold lapses after this long and the voucher can be
 * used again.
 */
export const VOUCHER_RESERVATION_MS = 2 * 60 * 60 * 1000;
const roundMoney = (value) => Math.round(value * 100) / 100;
const usableVoucherFilter = (userId, code) => ({
    userId,
    code: code.trim().toUpperCase(),
    status: "active",
    $and: [
        { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
        {
            $or: [
                { reservedFor: null },
                { reservedFor: { $exists: false } },
                { reservedAt: { $lt: new Date(Date.now() - VOUCHER_RESERVATION_MS) } },
            ],
        },
    ],
});
export const voucherService = {
    buyWithCoins: async (userId, valueNaira) => {
        if (!mongoose.Types.ObjectId.isValid(userId))
            throw new AppError("Invalid user id", 400);
        if (valueNaira <= 0)
            throw new AppError("Voucher value must be positive", 400);
        const COINS_PER_NAIRA = 0.1;
        const coinsCost = Math.ceil(valueNaira * COINS_PER_NAIRA);
        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            const { balance } = await coinService.spendCoins(userId, coinsCost, "purchase", { voucherValueNaira: valueNaira }, session);
            const code = `VCH-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
            const voucher = await VoucherModel.create([{ userId, code, valueNaira, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }], { session });
            await session.commitTransaction();
            return { voucher: voucher[0], newBalance: balance, coinsSpent: coinsCost };
        }
        catch (error) {
            await session.abortTransaction();
            throw error;
        }
        finally {
            session.endSession();
        }
    },
    validateForCheckout: async (userId, code, cartTotalNaira) => {
        if (!mongoose.Types.ObjectId.isValid(userId))
            throw new AppError("Invalid user id", 400);
        if (!code)
            throw new AppError("Voucher code is required", 400);
        const voucher = await VoucherModel.findOne(usableVoucherFilter(userId, code)).lean();
        if (!voucher)
            throw new AppError("Invalid, expired, or already used voucher", 400);
        if (voucher.minOrderValue && cartTotalNaira < voucher.minOrderValue) {
            throw new AppError(`This voucher needs an order of at least ₦${voucher.minOrderValue}`, 400);
        }
        const discountApplied = roundMoney(Math.min(voucher.valueNaira, cartTotalNaira));
        const newTotal = roundMoney(cartTotalNaira - discountApplied);
        return { valid: true, code: voucher.code, discountApplied, newTotal, expiresAt: voucher.expiresAt };
    },
    /**
     * Holds the customer's voucher for one payment reference and returns the
     * discount the server will apply. Throws when the voucher is not usable.
     */
    reserveForPayment: async (userId, code, reference, subtotalNaira) => {
        if (!mongoose.Types.ObjectId.isValid(userId))
            throw new AppError("Invalid user id", 400);
        if (!code.trim())
            throw new AppError("Voucher code is required", 400);
        const voucher = await VoucherModel.findOneAndUpdate(usableVoucherFilter(userId, code), { $set: { reservedFor: reference, reservedAt: new Date() } }, { returnDocument: "after" });
        if (!voucher)
            throw new AppError("Invalid, expired, or already used voucher", 400);
        if (voucher.minOrderValue && subtotalNaira < voucher.minOrderValue) {
            await voucherService.releaseReservation(reference);
            throw new AppError(`This voucher needs an order of at least ₦${voucher.minOrderValue}`, 400);
        }
        return {
            code: voucher.code,
            discountApplied: roundMoney(Math.min(voucher.valueNaira, subtotalNaira)),
        };
    },
    /** Frees a voucher held for a payment that did not go ahead. */
    releaseReservation: async (reference) => {
        await VoucherModel.updateOne({ reservedFor: reference, status: "active" }, { $set: { reservedFor: null, reservedAt: null } });
    },
    /**
     * Marks the voucher as spent on a paid order. It accepts the voucher if this
     * payment still holds it, or if the hold lapsed and nobody else took it.
     * Returns null when the voucher was already spent elsewhere.
     */
    consumeAfterPayment: async (userId, code, orderRef) => {
        const now = new Date();
        return VoucherModel.findOneAndUpdate({
            userId,
            code: code.toUpperCase(),
            status: "active",
            $or: [
                { reservedFor: orderRef },
                { reservedFor: null },
                { reservedFor: { $exists: false } },
                { reservedAt: { $lt: new Date(now.getTime() - VOUCHER_RESERVATION_MS) } },
            ],
        }, { $set: { status: "used", usedAt: now, orderId: orderRef, reservedFor: null, reservedAt: null } }, { returnDocument: "after" });
    },
    listUserVouchers: async (userId) => {
        if (!mongoose.Types.ObjectId.isValid(userId))
            throw new AppError("Invalid user id", 400);
        const vouchers = await VoucherModel.find({ userId }).sort({ createdAt: -1 }).lean();
        return vouchers;
    },
    getMarketplaceVouchers: async () => {
        const vouchers = await VoucherModel.find({
            isMarketplace: true,
            status: "active",
            $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
        })
            .sort({ priceInCoins: 1 })
            .lean();
        return vouchers;
    },
};
//# sourceMappingURL=voucher.service.js.map