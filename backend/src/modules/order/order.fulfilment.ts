import crypto from "crypto";
import mongoose from "mongoose";
import { OrderModel, IOrder } from "./order.model.js";
import { ServiceModel } from "../service/service.model.js";
import { ServiceCodeModel } from "../service/serviceCode.model.js";
import { BookingModel } from "../booking/booking.model.js";
import { CustomerModel } from "../user/user.model.js";

/**
 * Turns a paid order into what the customer bought: one service code per unit
 * and one booking per order line.
 *
 * Safe to run more than once for the same order. Codes are keyed by
 * (order, line, unit) and bookings by (order, line) with unique indexes, so a
 * repeat run (webhook and verify racing, a retry after a crash) finds the
 * records it already made instead of issuing new ones. It does not need a
 * MongoDB transaction.
 */

// No 0/O or 1/I, so codes are easy to read out at the counter.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const MAX_CODE_ATTEMPTS = 5;

/** Paid orders older than this without codes are picked up by the retry job. */
const RETRY_AFTER_MS = 2 * 60 * 1000;
const RETRY_INTERVAL_MS = 5 * 60 * 1000;
/** After this many failed runs the order is left for a person (it is already flagged needsReview). */
const MAX_AUTOMATIC_ATTEMPTS = 5;
const FULFILMENT_REVIEW_REASON = "Payment received but codes could not be issued";

const randomCode = (): string => {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)];
  }
  return code;
};

interface DuplicateKeyError {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

const isDuplicateKey = (error: unknown): error is DuplicateKeyError =>
  typeof error === "object" && error !== null && (error as DuplicateKeyError).code === 11000;

const isOrderSlotConflict = (error: DuplicateKeyError): boolean =>
  Boolean(error.keyPattern && "orderId" in error.keyPattern);

async function issueCode(
  order: IOrder,
  lineIndex: number,
  unitIndex: number,
  serviceId: mongoose.Types.ObjectId,
  vendorBusinessId: mongoose.Types.ObjectId,
  unitPriceNaira: number
): Promise<mongoose.Types.ObjectId> {
  const slot = { orderId: order._id, lineIndex, unitIndex };

  const existing = await ServiceCodeModel.findOne(slot).select("_id").lean();
  if (existing) return existing._id as mongoose.Types.ObjectId;

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    try {
      const created = await ServiceCodeModel.create({
        ...slot,
        userId: order.userId,
        vendorBusinessId,
        serviceId,
        auth_code: randomCode(),
        serv_code: randomCode(),
        purchasePrice: unitPriceNaira,
        status: "active",
        issuedAt: new Date(),
        isVoided: false,
      });
      return created._id as mongoose.Types.ObjectId;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      if (isOrderSlotConflict(error)) {
        // Another run issued this unit's code first; use theirs.
        const winner = await ServiceCodeModel.findOne(slot).select("_id").lean();
        if (winner) return winner._id as mongoose.Types.ObjectId;
      }
      // Otherwise a random code collided with an existing one: try again.
    }
  }
  throw new Error(`Could not generate a unique service code for order ${order.ref}`);
}

async function upsertBooking(
  order: IOrder,
  lineIndex: number,
  fields: {
    serviceId: mongoose.Types.ObjectId;
    vendorId: mongoose.Types.ObjectId;
    quantity: number;
    totalPriceNaira: number;
    serviceCodeIds: mongoose.Types.ObjectId[];
    branch?: string;
    preferredDate?: string;
  }
): Promise<mongoose.Types.ObjectId> {
  const slot = { orderId: order._id, lineIndex };
  const insert = {
    ...slot,
    ...fields,
    userId: order.userId,
    status: "pending" as const,
    bookedAt: order.paidAt ?? new Date(),
  };

  try {
    const booking = await BookingModel.findOneAndUpdate(
      slot,
      { $setOnInsert: insert },
      { upsert: true, returnDocument: "after", projection: { _id: 1 } }
    ).lean();
    return booking!._id as mongoose.Types.ObjectId;
  } catch (error) {
    // Two upserts racing on the same slot: one wins, read it back.
    if (!isDuplicateKey(error)) throw error;
    const winner = await BookingModel.findOne(slot).select("_id").lean();
    if (!winner) throw error;
    return winner._id as mongoose.Types.ObjectId;
  }
}

export async function fulfilOrder(orderId: mongoose.Types.ObjectId | string): Promise<IOrder | null> {
  const order = await OrderModel.findById(orderId);
  if (!order || order.status !== "paid") return order;
  if (order.fulfilledAt) return order;

  const items = order.items ?? [];
  if (items.length === 0) {
    order.needsReview = true;
    order.reviewReason = "Paid order has no line items to fulfil";
    order.fulfilmentError = order.reviewReason;
    await order.save();
    return order;
  }

  try {
    const serviceIds = [...new Set(items.map((item) => String(item.serviceId)))];
    // Look services up even if they were switched off after payment: the customer already paid.
    const services = await ServiceModel.find({ _id: { $in: serviceIds } })
      .select("vendorBusinessId")
      .lean();
    const vendorByService = new Map(
      services.map((service) => [String(service._id), service.vendorBusinessId as mongoose.Types.ObjectId])
    );

    const bookingIds: mongoose.Types.ObjectId[] = [];
    const codeIds: mongoose.Types.ObjectId[] = [];

    for (let lineIndex = 0; lineIndex < items.length; lineIndex += 1) {
      const item = items[lineIndex];
      const vendorBusinessId = vendorByService.get(String(item.serviceId));
      if (!vendorBusinessId) {
        throw new Error(`Service ${String(item.serviceId)} no longer exists`);
      }

      const lineCodes: mongoose.Types.ObjectId[] = [];
      for (let unitIndex = 0; unitIndex < item.qty; unitIndex += 1) {
        lineCodes.push(
          await issueCode(order, lineIndex, unitIndex, item.serviceId, vendorBusinessId, item.unitPriceNaira)
        );
      }
      codeIds.push(...lineCodes);

      bookingIds.push(
        await upsertBooking(order, lineIndex, {
          serviceId: item.serviceId,
          vendorId: vendorBusinessId,
          quantity: item.qty,
          totalPriceNaira: Math.round(item.unitPriceNaira * item.qty * 100) / 100,
          serviceCodeIds: lineCodes,
          branch: item.branch,
          preferredDate: item.date,
        })
      );
    }

    // Claim the "done" flag once. Only the run that sets it updates the
    // customer's totals, so retries never double-count spend.
    const claimed = await OrderModel.findOneAndUpdate(
      { _id: order._id, fulfilledAt: null },
      { $set: { fulfilledAt: new Date(), bookingIds }, $unset: { fulfilmentError: 1 } },
      { returnDocument: "after" }
    );

    if (claimed) {
      const purchased = items.map((item) => item.serviceId);
      await CustomerModel.updateOne(
        { _id: order.userId },
        {
          $addToSet: { subscriptions: { $each: codeIds } },
          $inc: { totalSpentNaira: order.totalPaid ?? 0 },
          $pull: { cartItems: { serviceId: { $in: purchased } } },
        }
      );
      // A retry succeeded: drop the review flag only if fulfilment was why it was set.
      if (claimed.needsReview && claimed.reviewReason === FULFILMENT_REVIEW_REASON) {
        await OrderModel.updateOne(
          { _id: claimed._id, reviewReason: FULFILMENT_REVIEW_REASON },
          { $set: { needsReview: false }, $unset: { reviewReason: 1 } }
        );
      }
      return claimed;
    }

    return OrderModel.findById(order._id);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Fulfilment failed for order ${order.ref}: ${message}`);
    await OrderModel.updateOne(
      { _id: order._id },
      {
        $inc: { fulfilmentAttempts: 1 },
        $set: {
          fulfilmentError: message.slice(0, 500),
          needsReview: true,
          reviewReason: order.reviewReason || FULFILMENT_REVIEW_REASON,
        },
      }
    );
    return OrderModel.findById(order._id);
  }
}

/**
 * Retries fulfilment for paid orders that have no codes yet, e.g. because the
 * server stopped mid-way. Runs every few minutes in the API process.
 */
export function startFulfilmentRetryJob(): NodeJS.Timeout {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const stuck = await OrderModel.find({
        status: "paid",
        fulfilledAt: null,
        "items.0": { $exists: true },
        fulfilmentAttempts: { $not: { $gte: MAX_AUTOMATIC_ATTEMPTS } },
        paidAt: { $lt: new Date(Date.now() - RETRY_AFTER_MS) },
      })
        .select("_id")
        .limit(50)
        .lean();
      for (const order of stuck) {
        await fulfilOrder(order._id as mongoose.Types.ObjectId);
      }
    } catch (error) {
      console.error("Fulfilment retry job failed:", error);
    } finally {
      running = false;
    }
  }, RETRY_INTERVAL_MS);
  timer.unref();
  return timer;
}
