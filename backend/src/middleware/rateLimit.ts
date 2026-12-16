import type { Request, Response, NextFunction, RequestHandler } from "express";
import { AppError } from "./errorMiddleware.js";
import { env } from "../config/env.js";

interface RateLimitOptions {
  /** Name for this limit; keeps counters for different routes apart. */
  name: string;
  /** Length of one counting window in milliseconds. */
  windowMs: number;
  /** Requests allowed per key in one window. */
  max: number;
  /**
   * What to count by. Defaults to the signed-in user, falling back to the
   * client IP (Express resolves it through `trust proxy`).
   */
  key?: (req: Request) => string;
  message?: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Drop finished windows once a minute so the map does not grow forever.
const sweep = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, 60_000);
sweep.unref();

export const clientIp = (req: Request): string => req.ip || req.socket.remoteAddress || "unknown";

export const userOrIp = (req: Request): string =>
  req.user?.userId ? `u:${req.user.userId}` : `ip:${clientIp(req)}`;

/**
 * Fixed-window, in-memory rate limiter.
 *
 * Counters live in this process only. With several server instances behind a
 * load balancer each instance counts separately, so the effective limit is
 * `max × instances`. Move the counters to Redis or MongoDB if that matters.
 */
export const rateLimit = (options: RateLimitOptions): RequestHandler => {
  const keyFor = options.key ?? userOrIp;
  const message = options.message ?? "Too many requests. Please wait a moment and try again.";

  return (req: Request, res: Response, next: NextFunction) => {
    if (env.disableRateLimits) return next();

    const now = Date.now();
    const key = `${options.name}:${keyFor(req)}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    const remaining = Math.max(options.max - bucket.count, 0);
    const resetSeconds = Math.ceil((bucket.resetAt - now) / 1000);
    res.setHeader("RateLimit-Limit", String(options.max));
    res.setHeader("RateLimit-Remaining", String(remaining));
    res.setHeader("RateLimit-Reset", String(resetSeconds));

    if (bucket.count > options.max) {
      res.setHeader("Retry-After", String(resetSeconds));
      return next(new AppError(message, 429));
    }
    next();
  };
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const emailFromBody = (req: Request): string => {
  const email = (req.body as { email?: unknown } | undefined)?.email;
  return typeof email === "string" ? email.trim().toLowerCase().slice(0, 254) : "";
};

/** Limits used across the API. Change the numbers here. */
export const limits = {
  // Auth (no signed-in user yet, so these count by IP)
  loginPerIp: rateLimit({ name: "login-ip", windowMs: 15 * MINUTE, max: 50, key: (r) => clientIp(r) }),
  loginPerAccount: rateLimit({
    name: "login-account",
    windowMs: 15 * MINUTE,
    max: 10,
    key: (r) => `${clientIp(r)}|${emailFromBody(r)}`,
    message: "Too many sign-in attempts. Please wait 15 minutes and try again.",
  }),
  demoLogin: rateLimit({
    name: "demo-login",
    windowMs: HOUR,
    max: 30,
    key: (r) => clientIp(r),
    message: "Too many demo login attempts. Please wait and try again.",
  }),
  register: rateLimit({ name: "register", windowMs: HOUR, max: 10, key: (r) => clientIp(r) }),
  forgotPassword: rateLimit({ name: "forgot-password", windowMs: HOUR, max: 5, key: (r) => clientIp(r) }),
  resetPassword: rateLimit({ name: "reset-password", windowMs: HOUR, max: 10, key: (r) => clientIp(r) }),

  // Money
  paymentInit: rateLimit({ name: "payment-init", windowMs: 10 * MINUTE, max: 20 }),
  paymentVerify: rateLimit({ name: "payment-verify", windowMs: 10 * MINUTE, max: 60 }),
  voucherValidate: rateLimit({ name: "voucher-validate", windowMs: 10 * MINUTE, max: 30 }),
  voucherBuy: rateLimit({ name: "voucher-buy", windowMs: HOUR, max: 20 }),
  serviceCodeCheck: rateLimit({ name: "service-code-check", windowMs: 10 * MINUTE, max: 30 }),
  serviceCodeRedeem: rateLimit({ name: "service-code-redeem", windowMs: 10 * MINUTE, max: 60 }),

  // Game (the service also enforces a per-round cooldown and daily caps)
  gameStart: rateLimit({ name: "game-start", windowMs: 10 * MINUTE, max: 30 }),
  gamePlay: rateLimit({ name: "game-play", windowMs: MINUTE, max: 90 }),
  gameCashout: rateLimit({ name: "game-cashout", windowMs: 10 * MINUTE, max: 30 }),

  // Forms
  listingRequest: rateLimit({ name: "listing-request", windowMs: HOUR, max: 5 }),
  booking: rateLimit({ name: "booking-create", windowMs: 10 * MINUTE, max: 20 }),
};
