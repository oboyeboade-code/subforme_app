import { ApiResponse } from "./client";
import { api } from "./client";
import type { ICartItem } from "./auth.api";

export type CartResponse = {
  cart: ICartItem[];
};

export const cartApi = {
  getCart(): Promise<ApiResponse<CartResponse>> {
    return api.get<CartResponse>("/api/cart");
  },

  addToCart(serviceId: string, quantity = 1): Promise<ApiResponse<CartResponse>> {
    return api.post<CartResponse>("/api/cart", { serviceId, quantity });
  },

  removeFromCart(serviceId: string): Promise<ApiResponse<CartResponse>> {
    return api.delete<CartResponse>(`/api/cart/${serviceId}`);
  },

  updateCartItem(serviceId: string, quantity: number): Promise<ApiResponse<CartResponse>> {
    return api.patch<CartResponse>(`/api/cart/${serviceId}`, { quantity });
  },

  clearCart(): Promise<ApiResponse<CartResponse>> {
    return api.delete<CartResponse>("/api/cart");
  },
};
