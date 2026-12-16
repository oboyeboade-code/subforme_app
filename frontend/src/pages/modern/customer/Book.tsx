import { FormEvent, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, ArrowLeft } from "lucide-react";
import useSWR from "swr";
import { Card, Input, Button, Pill } from "@/components/modern/UI";
import { serviceApi, bookingApi, getVendorBusinessName, type Service } from "@/lib/api/";
import { errorMessage } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

const KEYS = {
  SERVICES: "customer/services",
} as const;

const fetchServices = () => serviceApi.listServices().then((res) => res.data.services || []);

const Book = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  const { data: services = [] } = useSWR<Service[]>(KEYS.SERVICES, fetchServices, {
    revalidateOnFocus: false,
    onError: (err) =>
      toast({
        title: "Services error",
        description: err.message || "Try refreshing",
        variant: "destructive",
      }),
  });

  const searchParams = new URLSearchParams(location.search);
  const serviceId = searchParams.get("serviceId") || searchParams.get("ServiceId");
  const selectedService = services.find((o) => o._id === serviceId);

  const vendorName = selectedService ? getVendorBusinessName(selectedService.vendorBusinessId) : "";

  const tags = Array.isArray(selectedService?.tags)
    ? selectedService?.tags.join(", ")
    : selectedService?.tags;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;

    try {
      setLoading(true);
      await bookingApi.createBooking({
        serviceId: selectedService._id,
        bookedAt: new Date().toISOString(),
      });

      toast({
        title: "Booking confirmed",
        description: "Your reservation has been created.",
      });

      navigate("/app/bookings");
    } catch (err: unknown) {
      toast({
        title: "Booking failed",
        description: errorMessage(err, "Please try again"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-5 md:px-8 py-10 md:py-14">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="mb-6">
          <Link
            to="/app/services"
            className="inline-flex items-center gap-1.5 text-xs text-ink/60 hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to services
          </Link>
        </div>

        <Card className="p-7 md:p-10">
          <Pill tone="red" className="mb-4">
            Step 01 of 02
          </Pill>

          <h1 className="font-modern-display text-3xl md:text-4xl tracking-tight mb-6">
            Book this service
          </h1>

          {selectedService ? (
            <div className="mb-6 p-4 rounded-xl bg-ink/[0.04] border border-ink/15">
              <p className="text-xs uppercase tracking-wider text-ink/60">Booking for</p>

              <h2 className="font-modern-display text-xl text-ink">
                {selectedService.name} {vendorName ? `— ${vendorName}` : ""}
              </h2>

              <p className="font-modern-display text-lg text-print-red mt-1">
                ₦{selectedService.priceNaira?.toLocaleString() ?? 0}
              </p>

              {tags && <p className="text-sm text-ink/60 mt-1">{tags}</p>}
            </div>
          ) : (
            <div className="mb-6 p-4 rounded-xl bg-print-red/5 border border-print-red/20 text-print-red text-sm">
              No service selected. Please go back and choose a service.
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              name="name"
              label="Full name"
              placeholder="Ada Aluwe"
              required
              disabled={loading}
            />

            <Input
              name="email"
              type="email"
              label="Email"
              placeholder="ada@mail.com"
              required
              disabled={loading}
            />

            <label className="block">
              <span className="block text-xs font-medium text-ink/70 mb-1.5">Select location</span>

              <select
                required
                defaultValue=""
                disabled={loading}
                className="w-full rounded-xl border border-ink/12 bg-paper px-4 py-3 text-[15px] text-ink focus:outline-none focus:border-print-red/40 focus:ring-4 focus:ring-print-red/10 transition-all disabled:opacity-50"
              >
                <option value="" disabled>
                  Choose a branch
                </option>
                <option>Ikeja Branch</option>
                <option>Yaba Branch</option>
                <option>Lekki Branch</option>
              </select>
            </label>

            <Input name="date" type="date" label="Preferred date" required disabled={loading} />

            <Button type="submit" size="lg" fullWidth disabled={!selectedService || loading}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirming booking...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Confirm booking <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  );
};

export default Book;
