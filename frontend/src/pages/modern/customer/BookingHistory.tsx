import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Calendar,
  Building2,
  ChevronDown,
  ArrowRight,
  Loader2,
  CalendarCheck,
} from "lucide-react";
import { Card, Pill, Button } from "@/components/modern/UI";
import { bookingApi, type Booking, type IBookingVendor, type IBookingService } from "@/lib/api/";
import { toast } from "@/hooks/use-toast";

const STATUS_FILTERS = [
  { key: "all", label: "All" },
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
      return <Pill tone="orange">Pending approval</Pill>;
    case "confirmed":
      return <Pill tone="ink">Confirmed</Pill>;
    case "completed":
      return <Pill tone="green">Completed</Pill>;
    case "cancelled":
      return <Pill tone="red">Cancelled</Pill>;
    case "no_show":
      return <Pill tone="ink">No-show</Pill>;
    default:
      return <Pill tone="ink">{status}</Pill>;
  }
};

const BookingHistory = () => {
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
        title: "Could not load bookings",
        description: err.message || "Please refresh or try again later.",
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
        title: "Failed to cancel booking",
        description: err.message || "An error occurred while cancelling.",
        variant: "destructive",
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-8 md:py-12 space-y-8">
      {/* Header */}
      <div>
        <Pill tone="ink" className="mb-3">
          Appointments & Bookings
        </Pill>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-modern-display text-3xl md:text-4xl tracking-tight text-ink">
              Booking History
            </h1>
            <p className="text-sm text-ink/60 mt-1">
              Track and manage all your scheduled appointments and past service orders.
            </p>
          </div>
          <Link to="/app/services">
            <Button variant="outline" size="sm" className="gap-2">
              Browse services <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-ink/10">
        {STATUS_FILTERS.map((tab) => {
          const isActive = selectedStatus === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedStatus(tab.key)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                isActive
                  ? "bg-ink text-paper shadow-sm"
                  : "bg-ink/[0.04] text-ink/70 hover:bg-ink/[0.08]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="p-6 animate-pulse">
              <div className="flex justify-between items-start">
                <div className="space-y-2.5 w-2/3">
                  <div className="h-4 bg-ink/10 rounded w-1/4" />
                  <div className="h-6 bg-ink/10 rounded w-3/4" />
                  <div className="h-4 bg-ink/10 rounded w-1/2" />
                </div>
                <div className="h-6 bg-ink/10 rounded-full w-20" />
              </div>
            </Card>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <Card className="p-12 text-center flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-ink/[0.04] flex items-center justify-center">
            <CalendarCheck className="h-6 w-6 text-ink/40" />
          </div>
          <div>
            <h3 className="font-modern-display text-xl text-ink">
              {selectedStatus === "all"
                ? "No bookings yet"
                : `No ${selectedStatus} bookings`}
            </h3>
            <p className="text-sm text-ink/60 mt-1 max-w-sm mx-auto">
              {selectedStatus === "all"
                ? "When you schedule a service or reserve time with a provider, it will appear here."
                : `You don't have any bookings currently in the "${selectedStatus}" state.`}
            </p>
          </div>
          <Link to="/app/services">
            <Button variant="primary" size="sm" className="mt-2">
              Explore Available Services
            </Button>
          </Link>
        </Card>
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
            const vendorName = vendor?.businessName || "Service provider";
            const price = booking.totalPriceNaira ?? service?.priceNaira ?? 0;
            const canCancel =
              booking.status === "pending" || booking.status === "confirmed";
            const isConfirmingCancel = confirmCancelId === booking._id;
            const isCancellingThis = cancellingId === booking._id;

            return (
              <motion.div
                key={booking._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Card className="p-6 relative overflow-hidden transition-all hover:border-ink/20">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    {/* Left: Info */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-mono tracking-wider text-ink/50 uppercase">
                          #{booking._id.slice(-6).toUpperCase()}
                        </span>
                        {getStatusBadge(booking.status)}
                      </div>

                      <div>
                        <h2 className="font-modern-display text-xl text-ink">
                          {serviceName}
                        </h2>
                        <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-ink/70 mt-1">
                          <span className="flex items-center gap-1.5 font-medium text-ink">
                            <Building2 className="h-3.5 w-3.5 text-ink/50" />
                            {vendorName}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-ink/50" />
                            {formatDate(booking.bookedAt)}
                          </span>
                        </div>
                      </div>

                      {vendor?.address && (
                        <p className="text-xs text-ink/50">{vendor.address}</p>
                      )}
                    </div>

                    {/* Right: Price & Action */}
                    <div className="flex md:flex-col items-end justify-between md:justify-start gap-3 border-t md:border-t-0 pt-3 md:pt-0 border-ink/10">
                      <div className="text-left md:text-right">
                        <span className="text-xs text-ink/50 block">Amount</span>
                        <span className="font-modern-display text-lg text-ink font-semibold">
                          ₦{price.toLocaleString()}
                        </span>
                        {booking.quantity && booking.quantity > 1 && (
                          <span className="text-[11px] text-ink/50 block">
                            Qty: {booking.quantity}
                          </span>
                        )}
                      </div>

                      {/* Cancel Action */}
                      {canCancel && (
                        <div className="relative">
                          {isConfirmingCancel ? (
                            <div className="flex items-center gap-1.5 bg-paper p-1 rounded-lg border border-ink/15 shadow-sm">
                              <span className="text-xs text-ink/70 px-1.5">Cancel?</span>
                              <button
                                type="button"
                                disabled={isCancellingThis}
                                onClick={() => handleCancelBooking(booking._id)}
                                className="px-2 py-1 rounded bg-print-red text-white text-xs font-medium hover:bg-print-red/90 transition-colors disabled:opacity-50"
                              >
                                {isCancellingThis ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  "Yes"
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={isCancellingThis}
                                onClick={() => setConfirmCancelId(null)}
                                className="px-2 py-1 rounded border border-ink/20 text-ink text-xs font-medium hover:bg-ink/5 transition-colors"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmCancelId(booking._id)}
                              className="text-xs text-ink/70 hover:text-print-red hover:border-print-red/40"
                            >
                              Cancel Booking
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}

          {/* Load More Trigger */}
          {hasMore && (
            <div className="pt-4 flex justify-center">
              <Button
                variant="outline"
                size="md"
                disabled={isLoadingMore}
                onClick={() => fetchBookings(selectedStatus, nextCursor)}
                className="gap-2 px-6 rounded-full"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading bookings...
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4" />
                    Load more bookings
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BookingHistory;
