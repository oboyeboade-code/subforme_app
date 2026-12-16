import { useNavigate, useLocation, Link } from "react-router-dom";
import { useEditorial } from "@/hooks/use-editorial";
import { FormEvent, useState } from "react";
import useSWR from "swr";
import { AlertCircle, Loader2 } from "lucide-react";
import { serviceApi, bookingApi, getVendorBusinessName, type Service } from "@/lib/api/";
import { errorMessage } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const KEYS = {
  SERVICES: "customer/services",
} as const;

const fetchers = {
  [KEYS.SERVICES]: () => serviceApi.listServices().then((res) => res.data.services),
};

const SWR_OPTS = { revalidateOnFocus: false } as const;

const Book = () => {
  const navigate = useNavigate();
  const { pathFor } = useEditorial();
  const location = useLocation();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const {
    data: services = [],
    error: servicesError,
    isLoading: servicesLoading,
  } = useSWR<Service[]>(KEYS.SERVICES, fetchers[KEYS.SERVICES], {
    ...SWR_OPTS,
    onError: (err) =>
      toast({
        title: "Could not load services",
        description: err.message || "Try refreshing",
        variant: "destructive",
      }),
  });

  const searchParams = new URLSearchParams(location.search);
  const serviceId = searchParams.get("serviceId") || searchParams.get("ServiceId");
  const selectedService = services.find((s) => s._id === serviceId);

  const vendorName = selectedService ? getVendorBusinessName(selectedService.vendorBusinessId) : "";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedService) {
      toast({
        title: "Please select a service",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      await bookingApi.createBooking({
        serviceId: selectedService._id,
        bookedAt: new Date().toISOString(),
      });

      toast({
        title: "Booking submitted",
        description: "Your booking has been created.",
      });

      navigate(pathFor("/app/bookings"));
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

  if (servicesError) {
    return (
      <div className="max-w-xl mx-auto px-6 py-10">
        <div className="border-2 border-dashed border-ink/20 p-8 text-center bg-paper-deep/30">
          <AlertCircle className="h-10 w-10 text-print-red mx-auto mb-3" />
          <p className="font-editorial text-lg text-ink mb-1">Failed to load booking details</p>
          <p className="text-xs font-mono-display text-muted-foreground mb-4">
            Please check your connection
          </p>
          <Link
            to={pathFor("/app/services")}
            className="text-print-red underline font-mono-display text-xs uppercase tracking-wider"
          >
            ← Back to services
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-10">
      <header className="pb-6 border-b-2 border-ink mb-8">
        <p className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-print-red mb-2">
          Step · 01 of 02
        </p>
        <h1 className="font-editorial text-4xl text-ink">Book this service</h1>
      </header>

      {servicesLoading ? (
        <div className="mb-6 h-24 border-2 border-ink/20 bg-card animate-pulse" />
      ) : selectedService ? (
        <div className="mb-6 p-4 border-2 border-ink bg-card">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Booking for</p>
          <h2 className="font-editorial text-2xl text-ink">
            {selectedService.name} {vendorName ? `— ${vendorName}` : ""}
          </h2>
          <p className="font-editorial text-xl font-bold text-ink mt-1">
            ₦{selectedService.priceNaira?.toLocaleString() ?? 0}
          </p>
          {selectedService.tags && (
            <p className="text-sm text-print-red mt-1">
              {Array.isArray(selectedService.tags)
                ? selectedService.tags.join(", ")
                : selectedService.tags}
            </p>
          )}
        </div>
      ) : (
        <div className="mb-6 p-4 border-2 border-print-red text-print-red text-sm">
          No offer selected. Please go back and choose an offer.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Full name">
          <input
            type="text"
            required
            disabled={loading}
            className={inputCls}
            placeholder="Ada Aluwe"
          />
        </Field>

        <Field label="Email">
          <input
            type="email"
            required
            disabled={loading}
            className={inputCls}
            placeholder="ada@mail.com"
          />
        </Field>

        <Field label="Select location">
          <select required disabled={loading} className={inputCls} defaultValue="">
            <option value="" disabled>
              Choose a branch
            </option>
            <option>Ikeja Branch</option>
            <option>Yaba Branch</option>
            <option>Lekki Branch</option>
          </select>
        </Field>

        <Field label="Preferred date">
          <input type="date" required disabled={loading} className={inputCls} />
        </Field>

        <button
          type="submit"
          disabled={loading || !selectedService}
          className="w-full bg-print-red text-primary-foreground border-2 border-ink py-4 font-mono-display text-sm uppercase tracking-[0.2em] hover:bg-print-red/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Confirming booking...
            </>
          ) : (
            "Confirm booking →"
          )}
        </button>
      </form>
    </div>
  );
};

const inputCls =
  "w-full border-2 border-ink bg-card px-3 py-2.5 font-mono-display text-sm text-ink outline-none focus:bg-paper disabled:opacity-50";

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground block mb-1.5">
      {label}
    </span>
    {children}
  </label>
);

export default Book;
