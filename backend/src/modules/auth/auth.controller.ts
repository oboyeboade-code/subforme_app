import { Request, Response, NextFunction } from "express";
import { AppError } from "../../middleware/errorMiddleware.js";
import { env } from "../../config/env.js";
import { authService } from "./auth.service.js";

const isProduction = env.nodeEnv === "production";
// The frontend reaches the API through a same-origin proxy (/api → Render, see
// frontend/vercel.json), so the cookie is first-party and "lax" is enough.
// Set COOKIE_SAMESITE=none only if the frontend calls the API on another domain.
const sameSite = env.cookieSameSite;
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

type DemoRole = keyof typeof env.demoAccounts;
const DEMO_ROLES: readonly DemoRole[] = ["customer", "vendor", "admin", "super-admin"];
const isDemoRole = (value: unknown): value is DemoRole =>
  typeof value === "string" && DEMO_ROLES.includes(value as DemoRole);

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

  demoLogin: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const role = (req.body ?? {}).role;
      if (!isDemoRole(role)) throw new AppError("Invalid demo role", 400);
      if (!env.demoLoginEnabled) throw new AppError("Demo login is disabled", 403);

      const account = env.demoAccounts[role];
      if (!account) {
        throw new AppError(`Demo login is not configured for ${role}`, 403);
      }

      const result = await authService
        .login(account.email, account.password)
        .catch((error: unknown) => {
          if (error instanceof AppError && error.statusCode === 401) {
            console.warn(
              `[demo-login] credentials rejected for role "${role}"; check DEMO_* env vars.`
            );
          }
          throw error;
        });

      if (result.role !== role) {
        throw new AppError("Demo account role does not match the requested role", 503);
      }

      res.cookie("token", result.token, cookieOptions);
      res.status(200).json({
        status: "success",
        message: "Demo login successful",
        data: { role: result.role, uiVersion: result.uiVersion },
      });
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
        env.clientUrl ?? ""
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
