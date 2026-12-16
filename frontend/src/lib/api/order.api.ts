import { apiRequest, ApiResponse } from "./client";

/** A booking as returned by GET /api/orders/by-ref, with its service and codes filled in. */
export interface OrderBooking {
  _id: string;
  quantity?: number;
  status?: string;
  serviceId?: { _id: string; name?: string } | string | null;
  serviceCodeIds?: Array<{ _id: string; auth_code: string; serv_code: string; status: string }>;
}

export interface IOrder {
  ref: string;
  userId: string;
  /** Ids from verify; full bookings (with codes) from getOrderByRef. */
  bookingIds?: Array<string | OrderBooking>;
  paymentId?: string;
  currency?: string;
  subtotal: number;
  discount?: number;
  total: number;
  totalPaid: number;
  status: "pending" | "paid" | "failed";
  voucherCode?: string;
  voucherDiscount?: number;
  paidAt?: string;
  fulfilledAt?: string | null;
  paidWithVoucherOnly?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Order = IOrder;

export const orderApi = {
  getOrderByRef(ref: string): Promise<ApiResponse<Order>> {
    return apiRequest<Order>(`/api/orders/by-ref/${encodeURIComponent(ref)}`, { method: "GET" });
  },
};

export interface OrderCodeRow {
  id: string;
  serviceName: string;
  authCode: string;
  serviceCode: string;
  status: string;
}

/** Flattens a populated order into one row per service code, for the receipt page. */
export function collectOrderCodes(order: Order | null | undefined): OrderCodeRow[] {
  const rows: OrderCodeRow[] = [];
  for (const booking of order?.bookingIds ?? []) {
    if (!booking || typeof booking === "string") continue;
    const service = booking.serviceId;
    const serviceName =
      service && typeof service === "object" ? (service.name ?? "Service") : "Service";
    for (const code of booking.serviceCodeIds ?? []) {
      rows.push({
        id: code._id,
        serviceName,
        authCode: code.auth_code,
        serviceCode: code.serv_code,
        status: code.status,
      });
    }
  }
  return rows;
}
