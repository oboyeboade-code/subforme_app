/** Types for bookings, redemption codes and customer dashboard items. */

export type BookedService = {
  id: string;
  category: string;
  service: string;
  customer: string;
  bookedAt: string;
  authCode: string;
  redeemCode: string;
};

export type DashboardCartItem = { id: string; title: string; sub: string };
export type WishlistItem = { title: string; cat: string };

export type CodeStatus = "active" | "used" | "expired";

export type Code = {
  id: string;
  serviceId: string;
  customerId: string;

  code: string;

  issuedAt: string | Date;
  expiresAt?: string | null;

  status: CodeStatus;

  // optional populated relation (based on adaptCustomerFromCode)
  userId?:
    | string
    | {
        _id: string;
        email?: string;
        phone?: string;
      };
};

export type CodeRow = {
  id: string;
  serviceId: string;
  customerId: string;
  code: string;
  issuedAt: string;
  expiresAt: string;
  status: "active" | "expired" | "redeemed";
};
