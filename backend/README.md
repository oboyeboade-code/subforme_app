# Subforme Backend

This repository contains the Subforme TypeScript/Express API. It uses MongoDB through Mongoose, cookie-based JWT authentication, Paystack payments, Brevo password-reset email, and modular customer, vendor, admin, booking, voucher, order, and subscription features.

## Requirements

Use a supported Node.js version. The package currently targets Node.js 24.x. Install dependencies with:

```bash
npm ci
```

Copy `.env.example` to `.env` for local development and replace every placeholder with a real value:

```bash
cp .env.example .env
```

The server loads `.env` through `src/config/env.ts`. In production, inject these values through the hosting platform rather than committing an environment file.

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Runtime mode; use `production` for secure cross-site cookies |
| `PORT` | HTTP port; defaults to `5000` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random signing secret |
| `CLIENT_URL` | Allowed frontend origin and password-reset base URL |
| `BREVO_API_KEY` | Brevo v3 API key used to send password-reset email |
| `EMAIL` | Brevo-verified sender address |
| `EMAIL_FROM_NAME` | Optional sender display name; defaults to `Subforme` |
| `PAYSTACK_SECRET_KEY` | Paystack server-side secret |
| `TRUST_PROXY_HOPS` | Optional proxy hop count for client IPs; defaults to `2` for Vercel → Render |
| `COOKIE_SAMESITE` | Optional cookie override; defaults to `lax`, set `none` only for cross-domain frontends |
| `DISABLE_RATE_LIMITS` | Optional; set `true` to disable in-memory rate limits for local testing |
| `ALLOW_STANDALONE_MONGO` | Optional; set `true` to start without a replica set (transactions will fail at runtime) |
| `ENABLE_DEMO_LOGIN` | Optional; set `true` to enable `POST /api/demo-login` for the landing-page demo buttons |
| `DEMO_<ROLE>_EMAIL` / `DEMO_<ROLE>_PASSWORD` | Optional; account credentials for each demo role (`CUSTOMER`, `VENDOR`, `ADMIN`, `SUPER_ADMIN`); a role is only available when both are set |

## Commands

```bash
npm run dev          # development server with tsx and nodemon
npm run typecheck    # strict TypeScript validation
npm run build        # emit JavaScript to dist/
npm start            # run dist/server.js
npm run seed:dry-run # validate the seed plan without a database
npm run seed:validate # validate all seed documents against Mongoose schemas
npm run seed         # non-destructive deterministic upsert
npm run seed:reset   # clear seed-managed collections, then seed
```

The seed script creates linked users, profiles, vendor businesses, services, service codes, orders, payments, bookings, vouchers, coin ledger entries, game sessions and rounds, platform metrics, listing requests, contact messages, email logs, redemption logs, invitations, blacklist entries, and notifications. It is deterministic and idempotent by `_id`; `--reset` is explicit and only clears the collections managed by the script. All seed users use the development password `SeedPass123!`, so change or remove these records before exposing a seeded database.

Use `npm run seed:validate` before connecting to MongoDB. To write records, configure `MONGO_URI` and run `npm run seed`; use `npm run seed:reset` only against a disposable development database.

The API exposes `/health` as a lightweight health endpoint and `/` as the existing API status endpoint. Authentication uses an HTTP-only `token` cookie. The frontend reaches the API same-origin through the Vercel rewrite in production and the Vite dev proxy locally, so cookies are first-party and default to `sameSite=lax` in both environments. Set `COOKIE_SAMESITE=none` only if the frontend calls the API on another domain.

Service-code integration routes are protected as follows:

| Route | Access | Purpose |
|---|---|---|
| `POST /api/services/code/validate` | Authenticated customer | Validate a pair of codes assigned to the current customer without redeeming them |
| `GET /api/services/:serviceId/codes/counts` | Admin, super-admin, or owning vendor | Return active and total code counts for a service |
| `GET /api/services/:serviceId/codes` | Admin, super-admin, or owning vendor | List codes for a service; vendors can only access services owned by their business |
| `POST /api/vendor/me/redeem` | Owning vendor | Redeem a service/auth-code pair and create a redemption audit record |

## Module ownership

Cart and wishlist persistence remains embedded in the customer document, but their business logic is owned by `src/modules/cart/cart.service.ts` and `src/modules/wishlist/wishlist.service.ts`. The user module only provides legacy route compatibility and delegates to those feature services. Payment reconciliation is owned by the payment controller's shared reconciliation function, voucher consumption is only reachable through trusted payment reconciliation, and vendor service-code redemption is implemented in the vendor-business service.

## Demo login

The landing-page quick login buttons post `{ role }` to `POST /api/demo-login`. The endpoint is disabled unless `ENABLE_DEMO_LOGIN=true`, and a role is only available when both its `DEMO_<ROLE>_EMAIL` and `DEMO_<ROLE>_PASSWORD` variables are set (`ROLE` is `CUSTOMER`, `VENDOR`, `ADMIN`, or `SUPER_ADMIN`). The credentials are checked server-side and are never included in the frontend bundle; requests are rate-limited per IP.

For local development with seeded users, start the backend with:

```env
ENABLE_DEMO_LOGIN=true
DEMO_CUSTOMER_EMAIL=customer.one@subforme.local
DEMO_CUSTOMER_PASSWORD=SeedPass123!
DEMO_VENDOR_EMAIL=vendor.one@subforme.local
DEMO_VENDOR_PASSWORD=SeedPass123!
DEMO_ADMIN_EMAIL=admin@subforme.local
DEMO_ADMIN_PASSWORD=SeedPass123!
DEMO_SUPER_ADMIN_EMAIL=superadmin@subforme.local
DEMO_SUPER_ADMIN_PASSWORD=SeedPass123!
```

For production, set these variables on the backend host (for example Render), not in Vercel. Use dedicated demo accounts, especially for `admin` and `super-admin`, because anyone who can reach the site can request a session for any configured role. Do not point these variables at personal admin accounts or a database containing sensitive production data. No `VITE_DEMO_*` variables are used.

## Security notes

The Paystack webhook must remain ahead of `express.json()` so the raw body can be signature-verified. Order verification checks that the local order belongs to the authenticated user and that the paid amount matches the stored order. Booking transitions check the authenticated actor, booking ownership or vendor assignment, and valid status transitions. Listing requests and admin updates use allowlisted fields rather than spreading arbitrary request bodies into database updates.
