import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { CustomerModel } from "../user/user.model.js";
import { ServiceModel } from "../service/service.model.js";

export interface WishlistItemSummary {
  id: string;
  qty: 1;
}

const assertObjectId = (value: string, label: string): void => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
};

const toSummary = (item: { serviceId: mongoose.Types.ObjectId }): WishlistItemSummary => ({
  id: item.serviceId.toString(),
  qty: 1,
});

const getWishlist = async (userId: string): Promise<WishlistItemSummary[]> => {
  assertObjectId(userId, "user id");

  const customer = await CustomerModel.findById(userId)
    .select("wishlist.serviceId")
    .lean<{ wishlist?: Array<{ serviceId: mongoose.Types.ObjectId }> }>();

  if (!customer) throw new AppError("Customer not found", 404);
  return (customer.wishlist ?? []).map(toSummary);
};

export const wishlistService = {
  get: getWishlist,

  add: async (userId: string, serviceId: string): Promise<WishlistItemSummary[]> => {
    assertObjectId(userId, "user id");
    assertObjectId(serviceId, "service id");

    const service = await ServiceModel.findById(serviceId)
      .select("_id name image")
      .lean();
    if (!service) throw new AppError("Service not found", 404);

    const updated = await CustomerModel.findOneAndUpdate(
      { _id: userId, "wishlist.serviceId": { $ne: service._id } },
      {
        $push: {
          wishlist: {
            serviceId: service._id,
            name: service.name,
            image: service.image,
            addedAt: new Date(),
          },
        },
      },
      { returnDocument: "after", projection: { wishlist: 1 } }
    ).lean<{ wishlist?: Array<{ serviceId: mongoose.Types.ObjectId }> }>();

    if (!updated) {
      const customerExists = await CustomerModel.exists({ _id: userId });
      if (!customerExists) throw new AppError("Customer not found", 404);
      throw new AppError("Service already in wishlist", 400);
    }

    return (updated.wishlist ?? []).map(toSummary);
  },

  remove: async (userId: string, serviceId: string): Promise<WishlistItemSummary[]> => {
    assertObjectId(userId, "user id");
    assertObjectId(serviceId, "service id");

    const updated = await CustomerModel.findByIdAndUpdate(
      userId,
      { $pull: { wishlist: { serviceId } } },
      { returnDocument: "after", projection: { wishlist: 1 } }
    ).lean<{ wishlist?: Array<{ serviceId: mongoose.Types.ObjectId }> }>();

    if (!updated) throw new AppError("Customer not found", 404);
    return (updated.wishlist ?? []).map(toSummary);
  },

  clear: async (userId: string): Promise<WishlistItemSummary[]> => {
    assertObjectId(userId, "user id");

    const result = await CustomerModel.updateOne(
      { _id: userId },
      { $set: { wishlist: [] } }
    );
    if (result.matchedCount === 0) throw new AppError("Customer not found", 404);
    return [];
  },
};
