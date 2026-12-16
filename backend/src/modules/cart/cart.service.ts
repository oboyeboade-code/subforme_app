import mongoose from "mongoose";
import { AppError } from "../../middleware/errorMiddleware.js";
import { CustomerModel } from "../user/user.model.js";
import { ServiceModel } from "../service/service.model.js";

export interface CartItemSummary {
  id: string;
  qty: number;
}

interface CartItemForSummary {
  serviceId: mongoose.Types.ObjectId;
  quantity: number;
}

const assertObjectId = (value: string, label: string): void => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
};

const assertQuantity = (quantity: number): void => {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new AppError("Quantity must be a positive integer", 400);
  }
};

const toSummary = (item: CartItemForSummary): CartItemSummary => ({
  id: item.serviceId.toString(),
  qty: item.quantity,
});

const getCartItems = async (userId: string): Promise<CartItemSummary[]> => {
  assertObjectId(userId, "user id");

  const customer = await CustomerModel.findById(userId)
    .select("cartItems.serviceId cartItems.quantity")
    .lean<{ cartItems?: CartItemForSummary[] }>();

  if (!customer) throw new AppError("Customer not found", 404);
  return (customer.cartItems ?? []).map(toSummary);
};

export const cartService = {
  get: getCartItems,

  add: async (
    userId: string,
    serviceId: string,
    quantity = 1
  ): Promise<CartItemSummary[]> => {
    assertObjectId(userId, "user id");
    assertObjectId(serviceId, "service id");
    assertQuantity(quantity);

    const service = await ServiceModel.findById(serviceId)
      .select("_id name image priceNaira")
      .lean();
    if (!service) throw new AppError("Service not found", 404);

    const incremented = await CustomerModel.findOneAndUpdate(
      { _id: userId, "cartItems.serviceId": service._id },
      { $inc: { "cartItems.$.quantity": quantity } },
      { returnDocument: "after", projection: { cartItems: 1 } }
    ).lean<{ cartItems?: CartItemForSummary[] }>();

    if (incremented) return (incremented.cartItems ?? []).map(toSummary);

    const inserted = await CustomerModel.findOneAndUpdate(
      { _id: userId, "cartItems.serviceId": { $ne: service._id } },
      {
        $push: {
          cartItems: {
            serviceId: service._id,
            name: service.name,
            image: service.image,
            priceNaira: service.priceNaira,
            quantity,
            addedAt: new Date(),
          },
        },
      },
      { returnDocument: "after", projection: { cartItems: 1 } }
    ).lean<{ cartItems?: CartItemForSummary[] }>();

    if (!inserted) {
      const customerExists = await CustomerModel.exists({ _id: userId });
      if (!customerExists) throw new AppError("Customer not found", 404);
      return getCartItems(userId);
    }

    return (inserted.cartItems ?? []).map(toSummary);
  },

  update: async (
    userId: string,
    serviceId: string,
    quantity: number
  ): Promise<CartItemSummary[]> => {
    assertObjectId(userId, "user id");
    assertObjectId(serviceId, "service id");
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new AppError("Quantity must be a non-negative integer", 400);
    }

    if (quantity === 0) return cartService.remove(userId, serviceId);

    const updated = await CustomerModel.findOneAndUpdate(
      { _id: userId, "cartItems.serviceId": serviceId },
      { $set: { "cartItems.$.quantity": quantity } },
      {
        returnDocument: "after",
        projection: { "cartItems.serviceId": 1, "cartItems.quantity": 1 },
      }
    ).lean<{ cartItems?: CartItemForSummary[] }>();

    if (!updated) {
      const customerExists = await CustomerModel.exists({ _id: userId });
      if (!customerExists) throw new AppError("Customer not found", 404);
      throw new AppError("Item not in cart", 404);
    }

    return (updated.cartItems ?? []).map(toSummary);
  },

  remove: async (
    userId: string,
    serviceId: string
  ): Promise<CartItemSummary[]> => {
    assertObjectId(userId, "user id");
    assertObjectId(serviceId, "service id");

    const updated = await CustomerModel.findOneAndUpdate(
      { _id: userId },
      { $pull: { cartItems: { serviceId } } },
      { returnDocument: "after", projection: { cartItems: 1 } }
    ).lean<{ cartItems?: CartItemForSummary[] }>();

    if (!updated) throw new AppError("Customer not found", 404);
    return (updated.cartItems ?? []).map(toSummary);
  },

  clear: async (userId: string): Promise<CartItemSummary[]> => {
    assertObjectId(userId, "user id");

    const result = await CustomerModel.updateOne(
      { _id: userId },
      { $set: { cartItems: [] } }
    );
    if (result.matchedCount === 0) throw new AppError("Customer not found", 404);
    return [];
  },
};
