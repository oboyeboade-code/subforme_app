import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Building2,
  ChevronDown,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { bookingApi, type Booking, type IBookingVendor, type IBookingService } from "@/lib/api/";
import { toast } from "@/hooks/use-toast";
import { useEditorial } from "@/hooks/use-editorial";

const STATUS_FILTERS = [
  { key: "all", label: "All Records" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
] as const;

type StatusKey = (typeof STATUS_FILTERS)[number]["key"];

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "Flexible date";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStatusBadge = (status: Booking["status"]) => {
  switch (status) {
    case "pending":
      return (
        <span className="font-mono-display text-[10px] uppercase tracking-wider border border-ink bg-print-orange/20 px-2 py-0.5 text-ink">
          ● Pending
        </span>
      );
    case "confirmed":
      return (
        <span className="font-mono-display text-[10px] uppercase tracking-wider border border-ink bg-paper px-2 py-0.5 text-ink">
          ✓ Confirmed
        </span>
      );
    case "completed":
      return (
        <span className="font-mono-display text-[10px] uppercase tracking-wider border border-ink bg-print-green/20 px-2 py-0.5 text-ink">
          Completed
        </span>
      );
    case "cancelled":
      return (
        <span className="font-mono-display text-[10px] uppercase tracking-wider border border-ink text-ink/50 line-through px-2 py-0.5">
          Cancelled
        </span>
      );
    case "no_show":
      return (
        <span className="font-mono-display text-[10px] uppercase tracking-wider border border-ink text-ink/50 px-2 py-0.5">
          No Show
        </span>
      );
    default:
      return (
        <span className="font-mono-display text-[10px] uppercase tracking-wider border border-ink px-2 py-0.5">
          {status}
        </span>
      );
  }
};

const BookingHistory = () => {
  const { pathFor } = useEditorial();
  const [selectedStatus, setSelectedStatus] = useState<StatusKey>("all");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const fetchBookings = useCallback(async (status: StatusKey, cursor?: string | null) => {
    try {
      const isInitial = !cursor;
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const res = await bookingApi.getMyBookings({
        limit: 10,
        status: status === "all" ? undefined : status,
        cursor: cursor || undefined,
      });

      const { bookings: newItems, pagination } = res.data;

      if (isInitial) {
        setBookings(newItems);
      } else {
        setBookings((prev) => [...prev, ...newItems]);
      }

      setNextCursor(pagination.nextCursor);
      setHasMore(pagination.hasMore);
    } catch (err: any) {
      toast({
        title: "Could not load bookings ledger",
        description: err.message || "Please refresh or check connection.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings(selectedStatus);
  }, [selectedStatus, fetchBookings]);

  const handleCancelBooking = async (id: string) => {
    try {
      setCancellingId(id);
      await bookingApi.cancelBooking(id);
      setBookings((prev) =>
        prev.map((b) => (b._id === id ? { ...b, status: "cancelled" } : b))
      );
      toast({
        title: "Booking cancelled",
        description: "Your reservation has been cancelled.",
        variant: "default",
      });
      setConfirmCancelId(null);
    } catch (err: any) {
      toast({
        title: "Action failed",
        description: err.message || "Could not cancel booking.",
        variant: "destructive",
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 md:py-12 space-y-8">
      {/* Header */}
      <div className="border-b-2 border-ink pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono-display text-[11px] uppercase tracking-[0.25em] text-print-red mb-1">
            ▍ Customer Ledger
          </p>
          <h1 className="font-editorial text-3xl md:text-5xl font-semibold tracking-tight text-ink">
            Bookings Ledger
          </h1>
          <p className="text-xs uppercase tracking-wider text-ink/70 font-mono-display mt-2">
            Chronological record of service reservations & appointments
          </p>
        </div>

        <Link
          to={pathFor("/app/services")}
          className="inline-flex items-center gap-2 border-2 border-ink px-4 py-2 font-mono-display text-xs uppercase tracking-wider hover:bg-ink hover:text-paper transition-colors"
        >
          Book new service <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_FILTERS.map((tab) => {
          const isActive = selectedStatus === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedStatus(tab.key)}
              className={`border-2 border-ink px-3 py-1 font-mono-display text-xs uppercase tracking-wider transition-colors ${
                isActive
                  ? "bg-ink text-paper"
                  : "bg-paper text-ink hover:bg-ink hover:text-paper"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="border-2 border-ink/20 p-6 bg-card animate-pulse space-y-3"
            >
              <div className="h-4 bg-ink/10 w-1/4" />
              <div className="h-6 bg-ink/10 w-2/3" />
              <div className="h-4 bg-ink/10 w-1/3" />
            </div>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="border-2 border-ink bg-card p-12 text-center space-y-4">
          <p className="font-mono-display text-xs uppercase tracking-[0.2em] text-ink/50">
            — Empty Registry —
          </p>
          <h3 className="font-editorial text-2xl md:text-3xl font-semibold text-ink">
            {selectedStatus === "all"
              ? "No booking records found"
              : `No ${selectedStatus} bookings in register`}
          </h3>
          <p className="text-xs font-mono-display uppercase tracking-wider text-ink/60 max-w-md mx-auto">
            Redeemed vouchers and scheduled appointments appear in this ledger.
          </p>
          <div className="pt-2">
            <Link
              to={pathFor("/app/services")}
              className="inline-block border-2 border-ink px-5 py-2 font-mono-display text-xs uppercase tracking-widest hover:bg-ink hover:text-paper transition-colors"
            >
              Explore Catalog
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const service =
              typeof booking.serviceId === "object" && booking.serviceId !== null
                ? (booking.serviceId as IBookingService)
                : null;
            const vendor =
              typeof booking.vendorId === "object" && booking.vendorId !== null
                ? (booking.vendorId as IBookingVendor)
                : null;

            const serviceName = service?.name || "Service reservation";
            const vendorName = vendor?.businessName || "Provider";
            const price = booking.totalPriceNaira ?? service?.priceNaira ?? 0;
            const canCancel =
              booking.status === "pending" || booking.status === "confirmed";
            const isConfirmingCancel = confirmCancelId === booking._id;
            const isCancellingThis = cancellingId === booking._id;

            return (
              <article
                key={booking._id}
                className="border-2 border-ink bg-card transition-colors hover:border-ink/80 flex flex-col justify-between"
              >
                {/* Top strip */}
                <div className="border-b-2 border-ink px-4 py-2.5 flex items-center justify-between text-xs font-mono-display bg-paper-deep/40">
                  <span className="uppercase tracking-wider text-ink/70">
                    REF: #{booking._id.slice(-8).toUpperCase()}
                  </span>
                  {getStatusBadge(booking.status)}
                </div>

                {/* Main body */}
                <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="font-editorial text-2xl font-semibold text-ink">
                      {serviceName}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono-display text-xs uppercase tracking-wider text-ink/70">
                      <span className="flex items-center gap-1.5 text-ink font-semibold">
                        <Building2 className="h-3.5 w-3.5 text-print-red" />
                        {vendorName}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-ink/60" />
                        {formatDate(booking.bookedAt)}
                      </span>
                    </div>
                    {vendor?.address && (
                      <p className="text-xs text-ink/60">{vendor.address}</p>
                    )}
                  </div>

                  {/* Right side: Amount & Cancel */}
                  <div className="flex md:flex-col items-end justify-between md:justify-center gap-3 border-t md:border-t-0 pt-3 md:pt-0 border-ink/20">
                    <div className="text-left md:text-right">
                      <span className="font-mono-display text-[10px] uppercase tracking-wider text-ink/50 block">
                        Cost
                      </span>
                      <span className="font-editorial text-2xl font-bold text-ink">
                        ₦{price.toLocaleString()}
                      </span>
                      {booking.quantity && booking.quantity > 1 && (
                        <span className="font-mono-display text-[10px] uppercase text-ink/50 block">
                          Units: {booking.quantity}
                        </span>
                      )}
                    </div>

                    {canCancel && (
                      <div>
                        {isConfirmingCancel ? (
                          <div className="flex items-center gap-1 border-2 border-ink bg-paper p-1">
                            <span className="font-mono-display text-[10px] uppercase px-1">
                              Cancel?
                            </span>
                            <button
                              type="button"
                              disabled={isCancellingThis}
                              onClick={() => handleCancelBooking(booking._id)}
                              className="border border-ink bg-print-red text-paper px-2 py-0.5 font-mono-display text-[10px] uppercase hover:opacity-90 disabled:opacity-50"
                            >
                              {isCancellingThis ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                "Yes"
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={isCancellingThis}
                              onClick={() => setConfirmCancelId(null)}
                              className="border border-ink px-2 py-0.5 font-mono-display text-[10px] uppercase hover:bg-ink hover:text-paper"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(booking._id)}
                            className="border-2 border-ink px-3 py-1 font-mono-display text-xs uppercase tracking-wider hover:bg-print-red hover:text-paper hover:border-print-red transition-colors"
                          >
                            Cancel Booking
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {/* Load More Trigger */}
          {hasMore && (
            <div className="pt-6 flex justify-center">
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={() => fetchBookings(selectedStatus, nextCursor)}
                className="border-2 border-ink px-8 py-3 font-mono-display text-xs uppercase tracking-[0.2em] hover:bg-ink hover:text-paper transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Fetching Ledger...
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Load More Bookings
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BookingHistory;
