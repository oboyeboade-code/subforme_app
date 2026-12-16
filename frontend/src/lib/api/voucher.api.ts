import { ApiResponse } from "./client";
import { api } from "./client";

export interface IVoucher {
  _id: string;
  userId?: string;
  code: string;
  valueNaira: number;
  type?: string;
  minOrderValue?: number;
  status: "active" | "used" | "expired";
  issuedAt: string;
  expiresAt?: string;
  usedAt?: string;
  buyerUserIds?: string[];
  isMarketplace?: boolean;
  priceInCoins?: number;
  createdAt: string;
  updatedAt: string;
}

export type Voucher = IVoucher;

export const voucherApi = {
  buyWithCoins(valueNaira: number): Promise<
    ApiResponse<{
      voucher: { code: string; valueNaira: number; expiresAt: string | null };
      newBalance: number;
      coinsSpent: number;
    }>
  > {
    return api.post<{
      voucher: { code: string; valueNaira: number; expiresAt: string | null };
      newBalance: number;
      coinsSpent: number;
    }>("/api/vouchers/buy", { valueNaira });
  },

  validateVoucher(
    code: string,
    cartTotal: number,
  ): Promise<
    ApiResponse<{
      valid: boolean;
      code: string;
      discountApplied: number;
      newTotal: number;
      expiresAt: string | null;
    }>
  > {
    return api.post<{
      valid: boolean;
      code: string;
      discountApplied: number;
      newTotal: number;
      expiresAt: string | null;
    }>("/api/vouchers/validate", { code, cartTotal });
  },

  listMyVouchers(): Promise<
    ApiResponse<{
      vouchers: IVoucher[];
    }>
  > {
    return api.get<{ vouchers: IVoucher[] }>("/api/vouchers");
  },

  getMarketVouchers(): Promise<ApiResponse<{ vouchers: IVoucher[] }>> {
    return api.get<{ vouchers: IVoucher[] }>("/api/vouchers/market");
  },
};
