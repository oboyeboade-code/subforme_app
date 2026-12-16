import mongoose, { Schema } from "mongoose";
const OrderSchema = new Schema({
    ref: { type: String, unique: true, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    bookingIds: [{ type: Schema.Types.ObjectId, ref: "Booking" }],
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    currency: { type: String, default: "NGN" },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    totalPaid: { type: Number, required: true },
    status: {
        type: String,
        enum: ["pending", "paid", "failed"],
        default: "pending",
    },
    voucherCode: { type: String },
    voucherDiscount: { type: Number, default: 0 },
    items: [
        {
            _id: false,
            serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
            qty: { type: Number, required: true, min: 1 },
            unitPriceNaira: { type: Number, required: true, min: 0 },
            branch: { type: String },
            date: { type: String },
        },
    ],
    needsReview: { type: Boolean, default: false },
    reviewReason: { type: String },
    paidAt: { type: Date },
    fulfilledAt: { type: Date, default: null },
    fulfilmentError: { type: String },
    fulfilmentAttempts: { type: Number, default: 0 },
    paidWithVoucherOnly: { type: Boolean, default: false },
}, { timestamps: true });
OrderSchema.index({ userId: 1, createdAt: -1 });
// Lets the retry job find paid orders that still need codes.
OrderSchema.index({ status: 1, fulfilledAt: 1 });
export const OrderModel = mongoose.model("Order", OrderSchema);
//# sourceMappingURL=order.model.js.map