import { ApiResponse } from "./client";
import { api } from "./client";

export interface IPayment {
  userId: string;
  orderId?: string;
  bookingIds?: string[];
  transactionReference?: string;
  channel?: string;
  status: "pending" | "succeeded" | "failed";
  errorMessage?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentVerification = {
  status: string;
  message?: string;
  payment?: IPayment;
  [key: string]: unknown;
};

export type PaystackInit = {
  reference: string;
  /** Empty when `paid` is true. */
  authorization_url: string;
  access_code: string;
  subtotal?: number;
  discount?: number;
  total?: number;
  /** True when a voucher covered the whole order and no Paystack payment is needed. */
  paid?: boolean;
  /** Receipt page to open when `paid` is true. */
  redirect_url?: string;
};

export const paymentApi = {
  initPayment(payload: {
    items: Array<{ serviceId: string; qty: number; branch?: string; date?: string }>;
    cartTotal: number;
    email: string;
    voucherCode?: string;
    discountApplied?: number;
    callbackPath?: string;
  }): Promise<ApiResponse<PaystackInit>> {
    return api.post<PaystackInit>("/api/payments/init", payload);
  },

  verifyPayment(reference: string): Promise<ApiResponse<PaymentVerification>> {
    return api.get<PaymentVerification>(`/api/payments/verify/${encodeURIComponent(reference)}`);
  },
};
