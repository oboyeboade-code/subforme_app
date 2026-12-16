import { Request, Response, NextFunction } from "express";
import { AppError } from "../../middleware/errorMiddleware.js";
import { wishlistService } from "./wishlist.service.js";

export interface Params {
  serviceId: string;
}

export const wishlistController = {
  async get(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const wishlist = await wishlistService.get(req.user!.userId);
      res.status(200).json({ status: "success", message: "Wishlist fetched successfully", data: { wishlist } });
    } catch (error) {
      next(error);
    }
  },

  async add(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { serviceId } = req.body ?? {};
      if (!serviceId) throw new AppError("serviceId is required", 400);
      const wishlist = await wishlistService.add(req.user!.userId, serviceId);
      res.status(200).json({ status: "success", message: "Added to wishlist", data: { wishlist } });
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request<Params>, res: Response, next: NextFunction): Promise<void> {
    try {
      const { serviceId } = req.params;
      const wishlist = await wishlistService.remove(req.user!.userId, serviceId);
      res.status(200).json({ status: "success", message: "Removed from wishlist", data: { wishlist } });
    } catch (error) {
      next(error);
    }
  },

  async clear(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const wishlist = await wishlistService.clear(req.user!.userId);
      res.status(200).json({ status: "success", message: "Wishlist cleared", data: { wishlist } });
    } catch (error) {
      next(error);
    }
  },
};
