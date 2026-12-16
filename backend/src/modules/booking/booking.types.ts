import type { IBooking } from "./booking.model.js";

export interface BookingPagination {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedBookings {
  bookings: IBooking[];
  pagination: BookingPagination;
}

export interface FindBookingsOptions {
  limit?: number;
  cursor?: string;
  status?: string;
}
