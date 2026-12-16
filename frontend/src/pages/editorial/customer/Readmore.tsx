import { type PopulatedVendorBusiness } from "@/lib/api/service.api";
import { Link, useLocation, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import type { ComponentType } from "react";
import { motion } from "framer-motion";
import { toast } from "@/hooks/use-toast";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronRight,
  CreditCard,
  Pin,
  Info,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Store,
} from "lucide-react";
import useSWR, { useSWRConfig } from "swr";
import { cn, errorMessage } from "@/lib/utils";
import {
  cartApi,
  serviceApi,
  wishlistApi,
  type ICartItem,
  type IWishlistItem,
  type Service,
} from "@/lib/api/";
import CheckoutModal from "@/components/editorial/CheckoutModal";

const KEYS = {
  PROFILE: "profile",
  SERVICES: "customer/services",
  CART: "customer/cart",
  WISHLIST: "customer/wishlist",
  MINE: "subs/me",
} as const;

const SWR_OPTS = { revalidateOnFocus: false } as const;

const fetchers = {
  [KEYS.SERVICES]: () => serviceApi.listServices().then((res) => res.data.services),
  [KEYS.CART]: (): Promise<ICartItem[]> =>
    cartApi.getCart().then((res) => res.data.cart || []),
  [KEYS.WISHLIST]: (): Promise<IWishlistItem[]> =>
    wishlistApi.getWishlist().then((res) => res.data.wishlist || []),
};

const Skeleton = ({ className = "" }: { className?: string }) => (
  <div className={cn("animate-pulse bg-ink/10", className)} />
);

const ReadmoreSkeleton = () => (
  <div className="max-w-6xl mx-auto px-5 md:px-8 py-10 md:py-16">
    <Skeleton className="h-4 w-48 mb-8" />
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
      <div className="lg:col-span-7">
        <Skeleton className="aspect-square w-full" />
      </div>
      <div className="lg:col-span-5 space-y-6">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    </div>
  </div>
);

const Readmore = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const stateService = location.state?.service as Service | undefined;
  const { mutate: globalMutate } = useSWRConfig();

  const {
    data: services = [],
    error: servicesError,
    isLoading: servicesLoading,
  } = useSWR<Service[]>(KEYS.SERVICES, fetchers[KEYS.SERVICES], {
    ...SWR_OPTS,
    revalidateOnMount: !stateService,
    onError: (err) =>
      toast.error({
        title: "Services error",
        description: err.message || "Try refreshing",
      }),
  });

  const { data: cart = [], mutate: mutateCart } = useSWR<ICartItem[]>(
    KEYS.CART,
    fetchers[KEYS.CART],
    {
      ...SWR_OPTS,
      onError: (err) =>
        toast.error({
          title: "Cart error",
          description: err.message || "Try refreshing",
        }),
    },
  );

  const { data: wishlist = [], mutate: mutateWishlist } = useSWR<IWishlistItem[]>(
    KEYS.WISHLIST,
    fetchers[KEYS.WISHLIST],
    {
      ...SWR_OPTS,
      onError: (err) =>
        toast.error({
          title: "Wishlist error",
          description: err.message || "Try refreshing",
        }),
    },
  );

  const service = useMemo(
    () => stateService || services.find((item) => item._id === id),
    [id, services, stateService],
  );

  const cartMap = useMemo(
    () =>
      cart.reduce<Record<string, number>>((acc, item) => {
        acc[item.id] = item.qty;
        return acc;
      }, {}),
    [cart],
  );

  const wishlistSet = useMemo(
    () => new Set(wishlist.map((item) => item.id)),
    [wishlist],
  );

  const currentQty = service ? cartMap[service._id] ?? 1 : 1;
  const isInCart = service ? cartMap[service._id] !== undefined : false;
  const isInWishlist = service ? wishlistSet.has(service._id) : false;

  const [qty, setQty] = useState(1);
  const [qtyInput, setQtyInput] = useState("1");
  const [payOpen, setPayOpen] = useState(false);

  useEffect(() => {
    if (service) {
      setQty(currentQty);
      setQtyInput(String(currentQty));
    }
  }, [currentQty, service]);

  const handleWishlistToggle = async () => {
    if (!service) return;

    const previous = wishlist;
    const next = isInWishlist
      ? wishlist.filter((item) => item.id !== service._id)
      : [...wishlist, { id: service._id } as IWishlistItem];

    mutateWishlist(next, false);

    try {
      if (isInWishlist) {
        await wishlistApi.removeFromWishlist(service._id);
        toast.success({ title: "Removed from wishlist" });
      } else {
        await wishlistApi.addToWishlist(service._id);
        toast.success({ title: "Added to wishlist" });
      }
      mutateWishlist();
    } catch (err: unknown) {
      mutateWishlist(previous, false);
      toast.error({
        title: "Failed to update wishlist",
        description: errorMessage(err, "Try again"),
      });
    }
  };

  const handleShare = async () => {
    if (!service) return;

    try {
      if (navigator.share) {
        await navigator.share({
          title: service.name,
          text: service.description,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success({ title: "Link copied to clipboard" });
      }
    } catch {
      // Sharing can be cancelled by the user; no error message is necessary.
    }
  };

  const handleAddToCart = async () => {
    if (!service) return;

    const previous = cart;
    const existing = cart.find((item) => item.id === service._id);
    const next = existing
      ? cart.map((item) =>
          item.id === service._id ? { ...item, qty } : item,
        )
      : [...cart, { id: service._id, qty } as ICartItem];

    mutateCart(next, false);

    try {
      if (existing) {
        await cartApi.updateCartItem(service._id, qty);
      } else {
        await cartApi.addToCart(service._id, qty);
      }

      toast.success({
        title: "Cart updated",
        description: `${qty} × ${service.name}`,
      });
      mutateCart();
    } catch (err: unknown) {
      mutateCart(previous, false);
      toast.error({
        title: "Failed to update cart",
        description: errorMessage(err, "Try again"),
      });
    }
  };

  const handleQtyChange = (newQty: number) => {
    const clamped = Math.max(1, Math.min(99, newQty));
    setQty(clamped);
    setQtyInput(String(clamped));
  };

  const handleQtyInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (value === "") {
      setQtyInput("");
      return;
    }
    if (!/^\d+$/.test(value)) return;
    setQtyInput(value);
  };

  const handleQtyInputBlur = () => {
    const value = Math.max(1, Math.min(99, Number.parseInt(qtyInput, 10) || 1));
    setQty(value);
    setQtyInput(String(value));
  };

  const handleCheckoutSuccess = async () => {
    await Promise.all([
      globalMutate(KEYS.CART),
      globalMutate(KEYS.PROFILE),
      globalMutate(KEYS.MINE),
    ]);
    setPayOpen(false);
  };

  if (!stateService && servicesLoading) return <ReadmoreSkeleton />;

  if (servicesError && !service) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-20">
        <EmptyState
          icon={AlertCircle}
          title="Could not load service"
          description="Something went wrong fetching this offer"
          ctaText="Back to Offers"
          ctaLink="/editorial/app/services"
        />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-20">
        <EmptyState
          icon={AlertCircle}
          title="Service not found"
          description="This offer may have been removed or is unavailable"
          ctaText="Browse Offers"
          ctaLink="/editorial/app/services"
        />
      </div>
    );
  }

  const vendor = (service.vendorBusinessId && typeof service.vendorBusinessId === "object" ? service.vendorBusinessId : null) as PopulatedVendorBusiness | null;
  const vendorName = vendor?.businessName || "Unknown Vendor";
  const subtotal = service.priceNaira * qty;
  const hasQtyChanged = qty !== currentQty;

  const payNowItems = [
    {
      ...service,
      qty,
      _id: service._id,
      name: service.name,
      priceNaira: service.priceNaira,
      image: service.image,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-10 md:py-16">
      <motion.nav
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 mb-10 font-mono-display text-xs uppercase tracking-[0.18em] text-ink/50"
      >
        <Link
          to="/editorial/app/services"
          className="hover:text-ink transition-colors"
        >
          Offers
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-ink">{service.category}</span>
      </motion.nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-7 lg:sticky lg:top-24"
        >
          <div className="relative aspect-square border-2 border-ink overflow-hidden bg-ink/[0.02]">
            {service.image ? (
              <img
                src={service.image}
                alt={service.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <div className="h-24 w-24 border-2 border-ink/20 flex items-center justify-center font-editorial italic text-4xl text-ink/30">
                  {service.name.slice(0, 2).toUpperCase()}
                </div>
              </div>
            )}

            <div className="absolute top-4 right-4 flex gap-2">
              <button
                onClick={handleShare}
                aria-label="Share offer"
                className="h-11 w-11 border-2 border-ink bg-paper text-ink flex items-center justify-center hover:bg-ink hover:text-white transition-colors"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                onClick={handleWishlistToggle}
                aria-label={
                  isInWishlist ? "Remove from wishlist" : "Add to wishlist"
                }
                className={cn(
                  "h-11 w-11 border-2 border-ink flex items-center justify-center transition-colors",
                  isInWishlist
                    ? "bg-print-red text-white hover:bg-print-red/90"
                    : "bg-paper text-ink hover:bg-ink hover:text-white",
                )}
              >
                <Pin
                  className={cn("h-4 w-4", isInWishlist && "fill-current")}
                />
              </button>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-5 flex flex-col"
        >
          <div className="flex items-start justify-between gap-5">
            <div>
              <p className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-3">
                {service.category}
              </p>
              <h1 className="font-editorial text-4xl md:text-5xl leading-[1.08] text-ink">
                {service.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-5 mb-10 text-ink/60">
            <Store className="h-4 w-4" />
            <span className="font-mono-display text-xs uppercase tracking-wider">
              Provided by <span className="text-ink">{vendorName}</span>
            </span>
          </div>

          <div className="mb-10 pb-7 border-y-2 border-ink py-6">
            <span className="block font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2">
              Price per unit
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-editorial italic text-5xl text-ink">
                ₦{service.priceNaira.toLocaleString()}
              </span>
              <span className="font-mono-display text-xs uppercase tracking-wider text-muted-foreground">
                / unit
              </span>
            </div>
          </div>

          <div className="space-y-10">
            <section>
              <h2 className="flex items-center gap-2 font-mono-display text-xs uppercase tracking-[0.2em] text-ink/50 mb-5">
                <Info className="h-3.5 w-3.5" />
                About Service
              </h2>
              <p className="font-editorial text-xl leading-relaxed text-ink/75">
                {service.description ||
                  "No detailed description provided for this service."}
              </p>
            </section>

            {vendor?.description && (
              <section className="border-2 border-ink p-6 bg-paper-deep/30">
                <h2 className="font-mono-display text-xs uppercase tracking-[0.2em] text-ink/50 mb-4">
                  Vendor Background
                </h2>
                <p className="text-sm leading-relaxed text-ink/70">
                  {vendor.description}
                </p>
              </section>
            )}
          </div>

          <section className="mt-12 pt-8 border-t-2 border-ink">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono-display text-xs uppercase tracking-[0.2em]">
                Purchase Options
              </span>
              <div className="flex items-center border-2 border-ink">
                <button
                  onClick={() => handleQtyChange(qty - 1)}
                  disabled={qty <= 1}
                  className="px-3 py-2 hover:bg-ink hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  value={qtyInput}
                  onChange={handleQtyInputChange}
                  onBlur={handleQtyInputBlur}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                  className="w-12 text-center font-mono-display text-sm bg-transparent focus:outline-none focus:bg-ink/[0.04]"
                  aria-label="Quantity"
                />
                <button
                  onClick={() => handleQtyChange(qty + 1)}
                  disabled={qty >= 99}
                  className="px-3 py-2 hover:bg-ink hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-4 border-t border-ink/20 mb-5">
              <span className="font-mono-display text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Subtotal
              </span>
              <span className="font-editorial italic text-2xl text-ink">
                ₦{subtotal.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleAddToCart}
                disabled={isInCart && !hasQtyChanged}
                className={cn(
                  "inline-flex items-center justify-center gap-2 border-2 border-ink px-4 py-3 font-mono-display text-[10px] uppercase tracking-[0.16em] transition-colors",
                  isInCart
                    ? hasQtyChanged
                      ? "bg-print-orange text-white hover:bg-print-orange/90"
                      : "bg-ink/40 text-white cursor-default"
                    : "hover:bg-ink hover:text-white",
                )}
              >
                {isInCart ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <ShoppingBag className="h-4 w-4" />
                )}
                {isInCart
                  ? hasQtyChanged
                    ? `Update to ${qty}`
                    : "In cart"
                  : "Add to cart"}
              </button>

              <button
                onClick={() => setPayOpen(true)}
                className="inline-flex items-center justify-center gap-2 bg-print-red text-white border-2 border-print-red px-4 py-3 font-mono-display text-[10px] uppercase tracking-[0.16em] hover:bg-print-red/90 transition-colors"
              >
                <CreditCard className="h-4 w-4" />
                Pay now
              </button>
            </div>

            <Link
              to="/editorial/app/services"
              className="mt-6 inline-flex items-center gap-2 font-mono-display text-[10px] uppercase tracking-[0.2em] text-ink hover:text-print-red transition-colors"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to offers
            </Link>
          </section>
        </motion.div>
      </div>

      <CheckoutModal
        open={payOpen}
        onOpenChange={setPayOpen}
        items={payNowItems}
        onSuccess={handleCheckoutSuccess}
        standalone
      />
    </div>
  );
};

interface EmptyStateProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  ctaText: string;
  ctaLink: string;
}

const EmptyState = ({
  icon: Icon,
  title,
  description,
  ctaText,
  ctaLink,
}: EmptyStateProps) => (
  <div className="w-full text-center py-12 border-2 border-dashed border-ink/20 bg-paper-deep/30">
    <Icon className="h-12 w-12 text-ink/30 mx-auto mb-4" />
    <h3 className="font-editorial text-2xl text-ink mb-2">{title}</h3>
    <p className="text-ink/60 font-mono-display text-xs uppercase tracking-wider mb-6">
      {description}
    </p>
    <Link
      to={ctaLink}
      className="inline-flex items-center gap-2 bg-print-red text-white px-6 py-3 border-2 border-print-red font-mono-display text-xs uppercase tracking-wider hover:bg-print-red/90 transition-colors"
    >
      {ctaText}
      <ArrowLeft className="h-4 w-4" />
    </Link>
  </div>
);

export default Readmore;