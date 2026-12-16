import mongoose, { Schema, Document } from "mongoose";

export interface IBooking extends Document {
  userId: mongoose.Types.ObjectId;
  vendorId: mongoose.Types.ObjectId;
  serviceId: mongoose.Types.ObjectId;
  orderId?: mongoose.Types.ObjectId;
  /** Order line this booking was created from; makes fulfilment idempotent. */
  lineIndex?: number;
  branch?: string;
  preferredDate?: string;
  serviceCodeIds?: mongoose.Types.ObjectId[];
  quantity?: number;
  totalPriceNaira?: number;
  status: "pending" | "confirmed" | "cancelled" | "no_show" | "completed";
  bookedAt: Date;
  confirmedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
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
  },
  { timestamps: true }
);

// One booking per paid order line, even if fulfilment runs twice.
BookingSchema.index(
  { orderId: 1, lineIndex: 1 },
  {
    unique: true,
    partialFilterExpression: { orderId: { $type: "objectId" }, lineIndex: { $type: "number" } },
  }
);
BookingSchema.index({ vendorId: 1, bookedAt: -1 });
BookingSchema.index({ userId: 1, bookedAt: -1 });

export const BookingModel = mongoose.model<IBooking>("Booking", BookingSchema);
