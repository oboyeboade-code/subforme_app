import { Request, Response, NextFunction } from "express";
import { AdminService } from "../admin/admin.service.js";
import { ok } from "../../utils/respond.js";
import { AppError } from "../../middleware/errorMiddleware.js";

const pid = (req: Request) =>
  Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

export const AdminController = {
  async overview(_req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.overview(), "Overview"); } catch (e) { next(e); }
  },

  async getVendors(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.getVendors(req.query), "Vendors"); } catch (e) { next(e); }
  },

  async getVendorById(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.getVendorById(pid(req)), "Vendor"); } catch (e) { next(e); }
  },

  async getServices(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.getServices(req.query), "Services"); } catch (e) { next(e); }
  },

  async getServiceCodes(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.getServiceCodes(req.query), "Service codes"); } catch (e) { next(e); }
  },

  async settings(_req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.settings(), "Settings"); } catch (e) { next(e); }
  },

  async createProvider(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.createProvider(req.body), "Provider created", 201); } catch (e) { next(e); }
  },

  async updateProvider(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.updateProvider(pid(req), req.body), "Provider updated"); } catch (e) { next(e); }
  },

  async deleteProvider(req: Request, res: Response, next: NextFunction) {
    try { await AdminService.deleteProvider(pid(req)); ok(res, { id: pid(req) }, "Provider deleted"); } catch (e) { next(e); }
  },

  async createService(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.createService(req.body), "Service created", 201); } catch (e) { next(e); }
  },

  async updateService(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.updateService(pid(req), req.body), "Service updated"); } catch (e) { next(e); }
  },

  async deleteService(req: Request, res: Response, next: NextFunction) {
    try { await AdminService.deleteService(pid(req)); ok(res, { id: pid(req) }, "Service deleted"); } catch (e) { next(e); }
  },

  async getAdmins(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.getAdmins(req.query), "Admins"); } catch (e) { next(e); }
  },

  async createAdmin(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.createAdmin(req.body), "Admin created", 201); } catch (e) { next(e); }
  },

  async updateAdmin(req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.updateAdmin(pid(req), req.body), "Admin updated"); } catch (e) { next(e); }
  },

  async deleteAdmin(req: Request, res: Response, next: NextFunction) {
    try { await AdminService.deleteAdmin(pid(req)); ok(res, { id: pid(req) }, "Admin deleted"); } catch (e) { next(e); }
  },

  async refreshCodes(_req: Request, res: Response, next: NextFunction) {
    try { ok(res, await AdminService.refreshCodes(), "Codes refreshed"); } catch (e) { next(e); }
  },

  async getContactMessages(req: Request, res: Response, next: NextFunction) {
    try {
      ok(res, await AdminService.getContactMessages(req.query), "Contact messages");
    } catch (error) {
      next(error);
    }
  },

  async updateContactMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = req.body ?? {};
      if (status !== "pending" && status !== "resolved" && status !== "archived") {
        throw new AppError("Invalid contact message status", 400);
      }
      const data = await AdminService.updateContactMessage(pid(req), { status });
      ok(res, data, "Contact message updated");
    } catch (error) {
      next(error);
    }
  },

  async getListingRequests(req: Request, res: Response, next: NextFunction) {
    try {
      ok(res, await AdminService.getListingRequests(req.query), "Listing requests");
    } catch (error) {
      next(error);
    }
  },

  async reviewListingRequest(req: Request, res: Response, next: NextFunction) {
    try {
      const reviewerId = req.user?.userId;
      if (!reviewerId) throw new AppError("Unauthorized", 401);
      const { status, reviewerNote } = req.body ?? {};
      if (status !== "approved" && status !== "rejected") {
        throw new AppError("Review status must be approved or rejected", 400);
      }
      const data = await AdminService.reviewListingRequest(
        pid(req),
        status,
        reviewerId,
        reviewerNote
      );
      ok(res, data, "Listing request reviewed");
    } catch (error) {
      next(error);
    }
  },
};
