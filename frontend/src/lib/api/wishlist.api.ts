import { ApiResponse } from "./client";
import { api } from "./client";
import { IWishlistItem } from "./auth.api";

export type WishlistResponse = {
  wishlist: IWishlistItem[];
};

export const wishlistApi = {
  getWishlist(): Promise<ApiResponse<WishlistResponse>> {
    return api.get<WishlistResponse>("/api/wishlist");
  },

  addToWishlist(serviceId: string): Promise<ApiResponse<WishlistResponse>> {
    return api.post<WishlistResponse>("/api/wishlist", { serviceId });
  },

  removeFromWishlist(serviceId: string): Promise<ApiResponse<WishlistResponse>> {
    return api.delete<WishlistResponse>(`/api/wishlist/${serviceId}`);
  },

  clearWishlist(): Promise<ApiResponse<WishlistResponse>> {
    return api.delete<WishlistResponse>("/api/wishlist");
  },
};
