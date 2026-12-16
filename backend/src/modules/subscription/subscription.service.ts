import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { CustomerModel } from "../user/user.model.js";

interface PopulatedSubscription {
  _id: mongoose.Types.ObjectId;
  auth_code?: string;
  serv_code?: string;
  status?: string;
  expiresAt?: Date;
  serviceId?: {
    _id: mongoose.Types.ObjectId;
    name?: string;
  };
}

interface CustomerSubscriptions {
  subscriptions?: PopulatedSubscription[];
}

export const subscriptionService = {
  subscriptions: async (userId: string) => {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new AppError("Invalid user id", 400);
    }

    const customer = await CustomerModel.findById(userId)
      .select("subscriptions")
      .populate({
        path: "subscriptions",
        select: "auth_code serv_code status serviceId expiresAt",
        populate: {
          path: "serviceId",
          model: "Service",
          select: "name _id",
        },
      })
      .lean<CustomerSubscriptions>();

    if (!customer) throw new AppError("Customer not found", 404);

    return (customer.subscriptions ?? []).filter(Boolean).map((subscription) => ({
      _id: subscription._id,
      auth_code: subscription.auth_code,
      serv_code: subscription.serv_code,
      status: subscription.status,
      expiresAt: subscription.expiresAt ?? null,
      serviceName: subscription.serviceId?.name ?? "Unknown Service",
      serviceId: subscription.serviceId?._id?.toString() ?? null,
    }));
  },
};
