import { Request, Response, NextFunction } from "express";
import { AppError } from "../../middleware/errorMiddleware.js";
import { authService } from "./auth.service.js";

const isProduction = process.env.NODE_ENV === "production";
// The frontend reaches the API through a same-origin proxy (/api → Render, see
// frontend/vercel.json), so the cookie is first-party and "lax" is enough.
// Set COOKIE_SAMESITE=none only if the frontend calls the API on another domain.
const sameSite = process.env.COOKIE_SAMESITE === "none" ? ("none" as const) : ("lax" as const);
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite,
  path: "/",
  maxAge: 24 * 60 * 60 * 1000,
};

const requireString = (value: unknown, field: string): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(`${field} is required`, 400);
  }
  return value.trim();
};

const requireEmail = (value: unknown): string => {
  const email = requireString(value, "Email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("Invalid email", 400);
  }
  return email;
};

const requirePassword = (value: unknown): string => {
  const password = requireString(value, "Password");
  if (password.length < 6) throw new AppError("Password too short", 400);
  return password;
};

export const authController = {
  register: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body ?? {};
      const email = requireEmail(body.email);
      const password = requirePassword(body.password);
      const name = requireString(body.name, "Name");
      const role = body.role ?? "customer";

      if (!req.user && role !== "customer") {
        throw new AppError("Public registration is only allowed for customers", 403);
      }
      if (req.user && !["admin", "super-admin"].includes(req.user.role) && role !== "customer") {
        throw new AppError("Not authorized to create this role", 403);
      }
      if (!["super-admin", "admin", "customer", "vendor"].includes(role)) {
        throw new AppError("Invalid role", 400);
      }

      const uiVersion = body.uiVersion === "editorial" ? "editorial" : body.uiVersion === "modern" ? "modern" : undefined;
      await authService.register({ email, password, name, role, uiVersion });
      res.status(201).json({ status: "success", message: "Registration successful" });
    } catch (error) {
      next(error);
    }
  },

  login: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body ?? {};
      const { token, role, uiVersion } = await authService.login(
        requireEmail(body.email),
        requirePassword(body.password)
      );
      res.cookie("token", token, cookieOptions);
      res.status(200).json({ status: "success", message: "Login successful", data: { role, uiVersion } });
    } catch (error) {
      next(error);
    }
  },

  me: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new AppError("Not authorized", 401);
      const data = await authService.me(req.user);
      res.status(200).json({ status: "success", data });
    } catch (error) {
      next(error);
    }
  },

  role: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) throw new AppError("Not authorized", 401);
      const userRole = await authService.role(req.user);
      res.status(200).json({ status: "success", data: userRole });
    } catch (error) {
      next(error);
    }
  },

  forgotPassword: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await authService.forgotPassword(
        requireEmail((req.body ?? {}).email),
        process.env.CLIENT_URL ?? ""
      );
      res.status(200).json({ status: "success", message: "Reset link sent to email" });
    } catch (error) {
      next(error);
    }
  },

  resetPassword: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body ?? {};
      await authService.resetPassword(
        requireString(body.token, "Token"),
        requirePassword(body.password)
      );
      res.status(200).json({ status: "success", message: "Password reset successful" });
    } catch (error) {
      next(error);
    }
  },

  logout: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = req.cookies?.token as string | undefined;
      await authService.logout(token);
      res.clearCookie("token", cookieOptions);
      res.status(200).json({ status: "success", message: "Logged out successfully" });
    } catch (error) {
      next(error);
    }
  },
};
