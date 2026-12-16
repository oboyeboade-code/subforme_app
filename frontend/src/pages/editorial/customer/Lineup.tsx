import { getVendorBusinessName } from "@/lib/api/service.api";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useSWR, { useSWRConfig } from "swr";
import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  ListChecks,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";

import { cn, errorMessage } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { cartApi, serviceApi, type Service, type ICartItem } from "@/lib/api/";

/* ───────────────────────────────────────────
   KEYS & FETCHERS
   ─────────────────────────────────────────── */

const KEYS = {
  SERVICES: "customer/services",
  CART: "customer/cart",
  PROFILE: "profile",
  MINE: "subs/me",
} as const;

const SWR_OPTS = { revalidateOnFocus: false } as const;

const fetchServices = () => serviceApi.listServices().then((r) => r.data.services || []);
const fetchCart = () => cartApi.getCart().then((r) => r.data.cart || []);

/* ───────────────────────────────────────────
   PAGE
   ─────────────────────────────────────────── */

const Lineup = () => {
  const { mutate: globalMutate } = useSWRConfig();

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [payOpen, setPayOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price-low" | "price-high">("newest");

  const {
    data: offers = [],
    error: offersError,
    isLoading: offersLoading,
  } = useSWR<Service[]>(KEYS.SERVICES, fetchServices, {
    ...SWR_OPTS,
    onError: (err) =>
      toast.error({
        title: "Failed to load services",
        description: err.message || "Try refreshing",
      }),
  });

  const {
    data: cart = [],
    error: cartError,
    isLoading: cartLoading,
    mutate: mutateCart,
  } = useSWR<ICartItem[]>(KEYS.CART, fetchCart, {
    ...SWR_OPTS,
    onError: (err) =>
      toast.error({ title: "Failed to load lineup", description: err.message || "Try refreshing" }),
  });

  const cartMap = useMemo(
    () =>
      cart.reduce<Record<string, number>>((acc, item) => {
        acc[item.id] = item.qty;
        return acc;
      }, {}),
    [cart],
  );

  const items = useMemo(
    () =>
      offers
        .filter((o) => cartMap[o._id] !== undefined)
        .map((o) => ({ ...o, qty: cartMap[o._id] })),
    [offers, cartMap],
  );

  const filtered = useMemo(() => {
    let result = items;
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          getVendorBusinessName(i.vendorBusinessId).toLowerCase().includes(q),
      );
    }
    if (sortBy === "price-low") return [...result].sort((a, b) => a.priceNaira - b.priceNaira);
    if (sortBy === "price-high") return [...result].sort((a, b) => b.priceNaira - a.priceNaira);
    return result;
  }, [items, query, sortBy]);

  const totals = useMemo(() => {
    const units = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.priceNaira * i.qty, 0);
    const vendors = new Set(items.map((i) => getVendorBusinessName(i.vendorBusinessId, "—"))).size;
    return { units, subtotal, vendors };
  }, [items]);

  const handleQtyChange = async (service: Service & { qty: number }, next: number) => {
    const clamped = Math.max(0, Math.min(99, next));
    const prev = cart;
    let optimistic: ICartItem[];

    if (clamped === 0) {
      optimistic = cart.filter((c) => c.id !== service._id);
    } else {
      optimistic = cart.map((c) => (c.id === service._id ? { ...c, qty: clamped } : c));
    }
    mutateCart(optimistic, false);

    try {
      if (clamped === 0) {
        await cartApi.removeFromCart(service._id);
        toast({ title: "Removed from lineup", description: service.name });
      } else {
        await cartApi.updateCartItem(service._id, clamped);
      }
      mutateCart();
    } catch (err: unknown) {
      mutateCart(prev, false);
      toast.error({ title: "Update failed", description: errorMessage(err) });
    }
  };

  const handleRemove = (id: string, name: string) => {
    const prev = cart;
    mutateCart(
      cart.filter((c) => c.id !== id),
      false,
    );
    cartApi
      .removeFromCart(id)
      .then(() => {
        mutateCart();
        toast({ title: "Removed from lineup", description: name });
      })
      .catch((err: unknown) => {
        mutateCart(prev, false);
        toast.error({ title: "Remove failed", description: errorMessage(err) });
      });
  };

  const handleClear = async () => {
    if (!items.length) return;
    const prev = cart;
    mutateCart([], false);
    try {
      await cartApi.clearCart();
      toast.success({ title: "Lineup cleared" });
    } catch (err: unknown) {
      mutateCart(prev, false);
      toast.error({ title: "Failed", description: errorMessage(err) });
    }
  };

  const handleCheckoutSuccess = async () => {
    await Promise.all([
      globalMutate(KEYS.CART),
      globalMutate(KEYS.PROFILE),
      globalMutate(KEYS.MINE),
    ]);
    setCheckoutOpen(false);
    setPayOpen(null);
  };

  const currentPayItem = payOpen ? items.find((i) => i._id === payOpen) : null;
  const payNowItems = currentPayItem ? [currentPayItem] : [];

  const activeFilters = (query.trim() ? 1 : 0) + (sortBy !== "newest" ? 1 : 0);
  const isLoading = offersLoading || cartLoading;
  const hasError = offersError || cartError;

  /* ─────── ERROR ─────── */

  if (hasError && !isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <EmptyState
          icon={AlertCircle}
          title="Could not load lineup"
          description="Something went wrong fetching your queue"
          ctaText="Refresh Page"
          ctaLink=""
        />
      </div>
    );
  }

  /* ─────── PAGE ─────── */

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* HERO BANNER */}
      <div className="relative border-2 border-ink p-8 md:p-10 mb-12 bg-card overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 border border-ink/20 bg-ink/5 px-3 py-1 font-mono-display text-[10px] uppercase tracking-wider text-ink/70">
              <ListChecks className="h-3 w-3" />
              On deck
            </span>
            <h1 className="font-editorial mt-3 text-3xl md:text-5xl text-ink leading-[1.05]">
              Your Lineup
            </h1>
            <p className="mt-2 text-ink/60 font-mono-display text-[10px] uppercase tracking-wider max-w-lg">
              Services queued up and ready to redeem. Tune the quantities, then hit checkout.
            </p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="inline-flex items-center gap-2 border-2 border-ink bg-print-red text-white px-5 py-3 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:bg-ink hover:text-paper transition-colors shrink-0"
            >
              <CreditCard className="h-4 w-4" />
              Checkout · ₦{totals.subtotal.toLocaleString("en-NG")}
            </button>
          )}
        </div>

        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle at 2px 2px, black 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* STATS */}
      <section className="mb-12">
        <SectionHeader eyebrow="Overview" title="Lineup Summary" pageNum="Pg. 01" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <EdStat label="Items" value={items.length} icon={ListChecks} />
          <EdStat label="Units" value={totals.units} icon={Zap} />
          <EdStat label="Vendors" value={totals.vendors} icon={Sparkles} />
          <EdStat
            label="Subtotal"
            value={`₦${totals.subtotal.toLocaleString("en-NG")}`}
            icon={CreditCard}
            highlight
          />
        </div>
      </section>

      {/* SECTION HEADER */}
      <SectionHeader
        eyebrow="Queue"
        title={items.length ? "In the lineup" : "Nothing queued"}
        pageNum="Pg. 02"
        meta={
          items.length ? (
            <span className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {items.length} item{items.length === 1 ? "" : "s"}
            </span>
          ) : undefined
        }
      />

      {/* CONTROLS */}
      {items.length > 0 && (
        <div className="mb-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-ink/40" />
            <input
              type="text"
              placeholder="Search your lineup..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-11 pr-10 py-3 border-2 border-ink bg-card text-ink placeholder:text-ink/40 font-mono-display text-xs uppercase tracking-wider focus:outline-none focus:bg-paper transition-colors"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="absolute right-4 top-3.5 text-ink/40 hover:text-ink transition-colors"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-between">
            <div className="flex items-center gap-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as Parameters<typeof setSortBy>[0])}
                className="px-3 py-2 border-2 border-ink bg-card text-ink font-mono-display text-[10px] uppercase tracking-wider focus:outline-none transition-colors"
              >
                <option value="newest">Sort: Newest</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>

              {activeFilters > 0 && (
                <button
                  onClick={() => {
                    setQuery("");
                    setSortBy("newest");
                  }}
                  className="px-3 py-2 border-2 border-print-orange text-print-orange font-mono-display text-[10px] uppercase tracking-wider hover:bg-print-orange hover:text-white transition-colors"
                >
                  Clear filters ({activeFilters})
                </button>
              )}
            </div>

            <button
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 border-2 border-ink/30 px-3 py-2 font-mono-display text-[10px] uppercase tracking-wider text-ink/70 hover:border-print-red hover:bg-print-red hover:text-white transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear lineup
            </button>
          </div>
        </div>
      )}

      {/* LIST */}
      {isLoading ? (
        <ul className="space-y-4">
          <LineupSkeleton count={3} />
        </ul>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Your lineup is empty"
          description="Queue services from Offers and they'll show up here, ready to redeem"
          ctaText="Browse Offers"
          ctaLink="/editorial/app/services"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-ink/20 bg-paper-deep/30">
          <p className="font-editorial text-xl text-ink mb-1">No matches found</p>
          <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground">
            Try adjusting your search or sorting criteria
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map((item) => {
            const vendorName = getVendorBusinessName(item.vendorBusinessId);
            const lineTotal = item.priceNaira * item.qty;

            return (
              <li key={item._id}>
                <div className="border-2 border-ink bg-card p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4">
                  {/* IMAGE / THUMBNAIL */}
                  <Link
                    to={`/editorial/app/readmore/${item._id}`}
                    className="relative h-20 w-20 shrink-0 border-2 border-ink bg-print-orange/20 flex items-center justify-center font-editorial italic text-2xl text-ink group overflow-hidden"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{item.name.slice(0, 2).toUpperCase()}</span>
                    )}
                  </Link>

                  {/* META */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono-display text-[9px] uppercase tracking-wider border border-ink/30 px-2 py-0.5 bg-paper">
                        {item.category}
                      </span>
                      {vendorName && (
                        <span className="font-mono-display text-[9px] text-ink/50 uppercase tracking-wider truncate">
                          via {vendorName}
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/editorial/app/readmore/${item._id}`}
                      className="block font-editorial text-2xl text-ink leading-tight hover:text-print-red transition-colors truncate"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground">
                      ₦{item.priceNaira.toLocaleString("en-NG")} / unit
                    </p>
                  </div>

                  {/* QTY & ACTION CONTROLS */}
                  <div className="flex items-center justify-between md:justify-end gap-5 shrink-0 border-t md:border-t-0 border-ink/10 pt-3 md:pt-0">
                    <div className="inline-flex items-center border-2 border-ink bg-paper">
                      <button
                        onClick={() => handleQtyChange(item, item.qty - 1)}
                        className="h-9 w-9 flex items-center justify-center hover:bg-ink hover:text-paper transition-colors border-r-2 border-ink"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono-display text-sm font-bold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        onClick={() => handleQtyChange(item, item.qty + 1)}
                        disabled={item.qty >= 99}
                        className="h-9 w-9 flex items-center justify-center hover:bg-ink hover:text-paper disabled:opacity-30 transition-colors border-l-2 border-ink"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[6rem]">
                      <p className="font-editorial text-2xl text-print-red tabular-nums leading-none">
                        ₦{lineTotal.toLocaleString("en-NG")}
                      </p>
                      {item.qty > 1 && (
                        <p className="font-mono-display text-[9px] uppercase tracking-wider text-muted-foreground mt-1">
                          {item.qty} × ₦{item.priceNaira.toLocaleString("en-NG")}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPayOpen(item._id)}
                        className="h-9 w-9 border-2 border-ink bg-print-red text-white flex items-center justify-center hover:bg-ink transition-colors"
                        aria-label="Redeem this item only"
                        title="Redeem this item only"
                      >
                        <CreditCard className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleRemove(item._id, item.name)}
                        className="h-9 w-9 border-2 border-ink bg-paper text-ink flex items-center justify-center hover:bg-print-red hover:text-white transition-colors"
                        aria-label="Remove item"
                        title="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* STICKY CHECKOUT BAR */}
      {items.length > 0 && (
        <div className="mt-12 sticky bottom-6 z-30">
          <div className="border-2 border-ink bg-card p-4 flex flex-wrap items-center justify-between gap-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex items-center gap-4">
              <span className="h-10 w-10 border-2 border-ink bg-print-orange flex items-center justify-center text-ink shrink-0">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Lineup total
                </p>
                <p className="font-editorial text-3xl text-ink leading-tight tabular-nums">
                  ₦{totals.subtotal.toLocaleString("en-NG")}
                </p>
              </div>
            </div>
            <button
              onClick={() => setCheckoutOpen(true)}
              className="inline-flex items-center gap-2 border-2 border-ink bg-print-red text-white px-6 py-3 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:bg-ink transition-colors"
            >
              <CreditCard className="h-4 w-4" />
              Redeem all
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* CHECKOUT MODALS */}
      {checkoutOpen && (
        <PlaceholderModal
          title="Checkout Modal"
          onClose={() => setCheckoutOpen(false)}
          onSuccess={handleCheckoutSuccess}
        />
      )}
      {payOpen && (
        <PlaceholderModal
          title="Single Item Checkout"
          onClose={() => setPayOpen(null)}
          onSuccess={handleCheckoutSuccess}
        />
      )}
    </div>
  );
};

/* ─────────────── SUB-COMPONENTS ─────────────── */

const SectionHeader = ({
  eyebrow,
  title,
  pageNum,
  meta,
}: {
  eyebrow?: string;
  title: string;
  pageNum?: string;
  meta?: React.ReactNode;
}) => (
  <header className="mb-6 pb-3 border-b-2 border-ink flex items-baseline justify-between gap-3 flex-wrap">
    <div>
      {eyebrow && (
        <p className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-0.5">
          {eyebrow}
        </p>
      )}
      <h2 className="font-editorial text-3xl text-ink">{title}</h2>
    </div>
    <div className="flex items-center gap-3">
      {meta}
      {pageNum && (
        <span className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {pageNum}
        </span>
      )}
    </div>
  </header>
);

const EdStat = ({
  label,
  value,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ElementType;
  highlight?: boolean;
}) => (
  <div
    className={cn(
      "border-2 border-ink px-4 py-3 bg-card",
      highlight && "bg-print-orange/10 border-print-orange",
    )}
  >
    <div className="flex items-center gap-2 mb-1 text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      <p className="font-mono-display text-[10px] uppercase tracking-[0.2em]">{label}</p>
    </div>
    <p className={cn("font-editorial text-2xl", highlight ? "text-print-red" : "text-ink")}>
      {value}
    </p>
  </div>
);

const LineupSkeleton = ({ count = 3 }: { count?: number }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <div
        key={i}
        className="p-4 md:p-5 flex flex-col md:flex-row gap-4 border-2 border-ink/20 bg-card animate-pulse"
      >
        <div className="h-20 w-20 bg-ink/10 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 bg-ink/10" />
          <div className="h-6 w-2/3 bg-ink/10" />
          <div className="h-3 w-20 bg-ink/10" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-9 w-28 bg-ink/10" />
          <div className="h-9 w-20 bg-ink/10" />
        </div>
      </div>
    ))}
  </>
);

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  ctaText: string;
  ctaLink: string;
}

const EmptyState = ({ icon: Icon, title, description, ctaText, ctaLink }: EmptyStateProps) => (
  <div className="w-full text-center py-16 border-2 border-dashed border-ink/20 bg-paper-deep/30">
    <Icon className="h-12 w-12 text-ink/30 mx-auto mb-4" />
    <h3 className="font-editorial text-2xl text-ink mb-2">{title}</h3>
    <p className="text-ink/60 font-mono-display text-xs uppercase tracking-wider mb-6 max-w-md mx-auto">
      {description}
    </p>
    <Link
      to={ctaLink}
      className="inline-flex items-center gap-2 bg-print-red text-white px-6 py-3 border-2 border-print-red font-mono-display text-xs uppercase tracking-wider hover:bg-print-red/90 transition-colors"
    >
      {ctaText}
      <ArrowRight className="h-4 w-4" />
    </Link>
  </div>
);

/* Fallback component for CheckoutModal import dependency */
const PlaceholderModal = ({
  title,
  onClose,
  onSuccess,
}: {
  title: string;
  onClose: () => void;
  onSuccess: () => void;
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
    <div className="border-2 border-ink bg-card p-6 max-w-md w-full shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <h3 className="font-editorial text-2xl text-ink mb-4">{title}</h3>
      <div className="flex justify-end gap-3">
        <button
          onClick={onClose}
          className="border-2 border-ink px-4 py-2 font-mono-display text-xs uppercase tracking-wider hover:bg-paper transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onSuccess}
          className="border-2 border-ink bg-print-red text-white px-4 py-2 font-mono-display text-xs uppercase tracking-wider hover:bg-ink transition-colors"
        >
          Confirm Pay
        </button>
      </div>
    </div>
  </div>
);

export default Lineup;
