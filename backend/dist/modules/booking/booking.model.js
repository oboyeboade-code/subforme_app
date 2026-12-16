import mongoose, { Schema } from "mongoose";
const BookingSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: "VendorBusiness", required: true },
    serviceId: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    lineIndex: { type: Number, min: 0 },
    branch: { type: String, maxlength: 200 },
    preferredDate: { type: String, maxlength: 50 },
    serviceCodeIds: [{ type: Schema.Types.ObjectId, ref: "ServiceCode" }],
    quantity: { type: Number, min: 1 },
    totalPriceNaira: { type: Number, min: 0 },
    status: {
        type: String,
        enum: ["pending", "confirmed", "cancelled", "no_show", "completed"],
        default: "pending",
    },
    bookedAt: { type: Date, default: Date.now },
    confirmedAt: { type: Date },
    completedAt: { type: Date },
}, { timestamps: true });
// One booking per paid order line, even if fulfilment runs twice.
BookingSchema.index({ orderId: 1, lineIndex: 1 }, {
    unique: true,
    partialFilterExpression: { orderId: { $type: "objectId" }, lineIndex: { $type: "number" } },
});
BookingSchema.index({ vendorId: 1, bookedAt: -1 });
BookingSchema.index({ userId: 1, bookedAt: -1 });
export const BookingModel = mongoose.model("Booking", BookingSchema);
//# sourceMappingURL=booking.model.js.map