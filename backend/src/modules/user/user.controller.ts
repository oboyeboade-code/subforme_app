import { Request, Response, NextFunction } from "express";
import { AppError } from "../../middleware/errorMiddleware.js";
import { cartService } from "../cart/cart.service.js";
import { wishlistService } from "../wishlist/wishlist.service.js";

const getServiceId = (req: Request): string => {
  const value = req.params.serviceId;
  const serviceId = Array.isArray(value) ? value[0] : value;
  if (!serviceId) throw new AppError("serviceId is required", 400);
  return serviceId;
};

export const userController = {
  wishlist: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const servicesData = await wishlistService.get(req.user!.userId);
      res.status(200).json({
        status: "success",
        message: "Wishlist fetched successfully",
        data: { services: servicesData },
      });
    } catch (error) {
      next(error);
    }
  },

  addToWishlist: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { serviceId } = req.body ?? {};
      if (!serviceId) throw new AppError("serviceId is required", 400);
      const updatedWishlist = await wishlistService.add(req.user!.userId, serviceId);
      res.status(200).json({
        status: "success",
        message: "Added to wishlist",
        data: { services: updatedWishlist },
      });
    } catch (error) {
      next(error);
    }
  },

  removeFromWishlist: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const serviceId = getServiceId(req);
      const updatedWishlist = await wishlistService.remove(req.user!.userId, serviceId);
      res.status(200).json({
        status: "success",
        message: "Removed from wishlist",
        data: { services: updatedWishlist },
      });
    } catch (error) {
      next(error);
    }
  },

  clearWishlist: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const wishlist = await wishlistService.clear(req.user!.userId);
      res.status(200).json({
        status: "success",
        message: "Wishlist cleared successfully",
        data: { services: wishlist },
      });
    } catch (error) {
      next(error);
    }
  },

  cart: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const cartData = await cartService.get(req.user!.userId);
      res.status(200).json({
        status: "success",
        message: "Cart fetched successfully",
        data: { cart: cartData },
      });
    } catch (error) {
      next(error);
    }
  },

  addToCart: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { serviceId, quantity } = req.body ?? {};
      if (!serviceId) throw new AppError("serviceId is required", 400);
      const cart = await cartService.add(req.user!.userId, serviceId, quantity);
      res.status(200).json({ status: "success", message: "Added to cart", data: { cart } });
    } catch (error) {
      next(error);
    }
  },

  removeFromCart: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const serviceId = getServiceId(req);
      const cart = await cartService.remove(req.user!.userId, serviceId);
      res.status(200).json({ status: "success", message: "Removed from cart", data: { cart } });
    } catch (error) {
      next(error);
    }
  },

  updateCartItem: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const serviceId = getServiceId(req);
      const { quantity } = req.body ?? {};
      const cart = await cartService.update(req.user!.userId, serviceId, quantity);
      res.status(200).json({ status: "success", message: "Cart updated", data: { cart } });
    } catch (error) {
      next(error);
    }
  },

  clearCart: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const cart = await cartService.clear(req.user!.userId);
      res.status(200).json({ status: "success", message: "Cart cleared", data: { cart } });
    } catch (error) {
      next(error);
    }
  },
};
