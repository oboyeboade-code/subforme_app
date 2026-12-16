import { ApiResponse } from "./client";
import { api } from "./client";

export interface IBookingVendor {
  _id: string;
  businessName: string;
  category?: string;
  logoUrl?: string;
  address?: string;
  contactPhone?: string;
  contactEmail?: string;
}

export interface IBookingService {
  _id: string;
  name: string;
  category?: string;
  description?: string;
  priceNaira?: number;
}

export interface IBooking {
  _id: string;
  userId: string;
  vendorId: string | IBookingVendor;
  serviceId: string | IBookingService;
  orderId?: string;
  serviceCodeIds?: string[];
  quantity?: number;
  totalPriceNaira?: number;
  status: "pending" | "confirmed" | "cancelled" | "no_show" | "completed";
  bookedAt: string;
  confirmedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type Booking = IBooking;

export interface BookingPagination {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedBookingsResponse {
  bookings: Booking[];
  pagination: BookingPagination;
}

export interface GetMyBookingsParams {
  limit?: number;
  cursor?: string;
  status?: string;
}

export const bookingApi = {
  /** The server sets vendor and price from the service; only these fields are read. */
  createBooking(payload: {
    serviceId: string;
    quantity?: number;
    bookedAt?: string;
    branch?: string;
  }): Promise<ApiResponse<Booking>> {
    return api.post<Booking>("/api/booking", payload);
  },

  getMyBookings(params?: GetMyBookingsParams): Promise<ApiResponse<PaginatedBookingsResponse>> {
    const query = new URLSearchParams();
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.cursor) query.set("cursor", params.cursor);
    if (params?.status) query.set("status", params.status);
    const qs = query.toString();
    return api.get<PaginatedBookingsResponse>(`/api/booking/me${qs ? `?${qs}` : ""}`);
  },

  confirmBooking(id: string): Promise<ApiResponse<Booking>> {
    return api.patch<Booking>(`/api/booking/${id}/confirm`);
  },

  completeBooking(id: string): Promise<ApiResponse<Booking>> {
    return api.patch<Booking>(`/api/booking/${id}/complete`);
  },

  cancelBooking(id: string): Promise<ApiResponse<Booking>> {
    return api.patch<Booking>(`/api/booking/${id}/cancel`);
  },
};
