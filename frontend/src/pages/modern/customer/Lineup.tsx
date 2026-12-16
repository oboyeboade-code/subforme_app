import { getVendorBusinessName } from "@/lib/api/service.api";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useSWR, { useSWRConfig } from "swr";
import { motion, AnimatePresence, type Variants } from "framer-motion";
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
} from "lucide-react";

import { Card, Pill, SectionHeader } from "@/components/modern/UI";
import CheckoutModal from "@/components/modern/CheckoutModal";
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
   ANIMATION
   ─────────────────────────────────────────── */

const fade: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.04 },
  }),
};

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
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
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
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
      {/* HERO */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="relative overflow-hidden rounded-[24px] p-7 md:p-10 mb-12 text-paper bg-gradient-to-br from-print-red to-print-orange">
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, white 1px, transparent 1px), radial-gradient(circle at 80% 60%, white 1px, transparent 1px)",
              backgroundSize: "40px 40px, 32px 32px",
            }}
          />
          <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/15 backdrop-blur border border-paper/25 px-3 py-1 text-[11px] font-medium">
                <ListChecks className="h-3 w-3" />
                On deck
              </span>
              <h1 className="font-modern-display mt-4 text-4xl md:text-5xl tracking-tight leading-[1.05]">
                Your Lineup
              </h1>
              <p className="mt-2 text-paper/85 text-sm max-w-lg">
                Services queued up and ready to redeem. Tune the quantities, then hit checkout.
              </p>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-paper text-ink px-5 py-2.5 text-sm font-semibold hover:bg-paper/90 transition-colors shrink-0"
              >
                <CreditCard className="h-4 w-4" />
                Checkout · ₦{totals.subtotal.toLocaleString("en-NG")}
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* STATS */}
      <section className="mb-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <StatCard label="Items" value={items.length} i={0} />
          <StatCard label="Units" value={totals.units} i={1} />
          <StatCard label="Vendors" value={totals.vendors} i={2} />
          <StatCard
            label="Subtotal"
            value={`₦${totals.subtotal.toLocaleString("en-NG")}`}
            i={3}
            highlight
          />
        </div>
      </section>

      <SectionHeader
        eyebrow="Ready to redeem"
        title={items.length ? "In the queue" : "Nothing queued"}
        meta={items.length ? `${items.length} item${items.length === 1 ? "" : "s"}` : undefined}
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
              className="w-full pl-11 pr-10 py-2.5 rounded-xl border border-ink/12 bg-paper text-ink placeholder:text-ink/40 font-medium text-sm focus:outline-none focus:border-ink/30 transition-colors"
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

          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as Parameters<typeof setSortBy>[0])}
              className="px-3 py-2 rounded-lg border border-ink/12 bg-paper text-ink text-sm font-medium focus:outline-none focus:border-ink/30 transition-colors"
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>

            {activeFilters > 0 && (
              <button
                onClick={() => {
                  setQuery("");
                  setSortBy("newest");
                }}
                className="px-3 py-2 rounded-lg border border-print-orange/50 text-print-orange text-sm font-medium hover:bg-print-orange/10 transition-colors"
              >
                Clear ({activeFilters})
              </button>
            )}

            <button
              onClick={handleClear}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-xs font-medium text-ink/70 hover:bg-ink/[0.06] hover:border-ink/30 transition-colors"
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
          ctaLink="/app/services"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 rounded-[18px] border border-ink/12 bg-ink/[0.02]">
          <p className="font-modern-display text-lg text-ink mb-2">No matches</p>
          <p className="text-ink/55 text-sm">Try adjusting your search or sort</p>
        </div>
      ) : (
        <ul className="space-y-4">
          <AnimatePresence initial={false} mode="popLayout">
            {filtered.map((item, i) => {
              const vendorName = getVendorBusinessName(item.vendorBusinessId);
              const lineTotal = item.priceNaira * item.qty;

              return (
                <motion.li
                  key={item._id}
                  layout
                  variants={fade}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, x: -20 }}
                  custom={i}
                >
                  <Card className="p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4">
                    {/* IMAGE */}
                    <Link
                      to={`/app/readmore/${item._id}`}
                      className="relative h-24 w-24 md:h-20 md:w-20 shrink-0 rounded-2xl overflow-hidden bg-ink/[0.04] border border-ink/10"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center font-modern-display text-xl text-ink/25">
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </Link>

                    {/* META */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <Pill tone="ink" className="text-[10px]">
                          {item.category}
                        </Pill>
                        {vendorName && (
                          <span className="text-[11px] text-ink/45 uppercase tracking-wider truncate">
                            via {vendorName}
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/app/readmore/${item._id}`}
                        className="block font-modern-display text-xl md:text-2xl text-ink leading-tight hover:text-print-red transition-colors truncate"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 text-xs text-ink/55">
                        ₦{item.priceNaira.toLocaleString("en-NG")}
                        <span className="text-ink/35"> / unit</span>
                      </p>
                    </div>

                    {/* QTY */}
                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                      <div className="inline-flex items-center rounded-full border border-ink/15 bg-paper">
                        <button
                          onClick={() => handleQtyChange(item, item.qty - 1)}
                          className="h-10 w-10 flex items-center justify-center rounded-l-full hover:bg-ink/[0.06] transition-colors"
                          aria-label="Decrease"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-10 text-center font-modern-display text-lg tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => handleQtyChange(item, item.qty + 1)}
                          disabled={item.qty >= 99}
                          className="h-10 w-10 flex items-center justify-center rounded-r-full hover:bg-ink/[0.06] disabled:opacity-30 transition-colors"
                          aria-label="Increase"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[6rem]">
                        <p className="font-modern-display text-lg md:text-xl text-print-red tabular-nums">
                          ₦{lineTotal.toLocaleString("en-NG")}
                        </p>
                        {item.qty > 1 && (
                          <p className="text-[10px] text-ink/45">
                            {item.qty} × ₦{item.priceNaira.toLocaleString("en-NG")}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setPayOpen(item._id)}
                          className="inline-flex items-center justify-center rounded-full bg-print-red text-paper hover:bg-print-red/90 h-10 w-10 transition-colors"
                          aria-label="Redeem this only"
                          title="Redeem this only"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleRemove(item._id, item.name)}
                          className="h-10 w-10 flex items-center justify-center rounded-full text-ink/40 hover:bg-ink/5 hover:text-print-red transition-colors"
                          aria-label="Remove"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* STICKY CHECKOUT BAR */}
      {items.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-10 sticky bottom-4 z-30"
        >
          <Card className="p-4 flex flex-wrap items-center justify-between gap-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.25)] backdrop-blur bg-paper/95">
            <div className="flex items-center gap-4">
              <span className="h-11 w-11 rounded-2xl bg-gradient-to-br from-print-red/15 to-print-orange/15 flex items-center justify-center text-print-red">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50">Lineup total</p>
                <p className="font-modern-display text-2xl tabular-nums">
                  ₦{totals.subtotal.toLocaleString("en-NG")}
                </p>
              </div>
            </div>
            <button
              onClick={() => setCheckoutOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-print-red to-print-orange text-paper px-6 py-3 text-sm font-semibold hover:brightness-105 transition-all"
            >
              <CreditCard className="h-4 w-4" />
              Redeem all
              <ArrowRight className="h-4 w-4" />
            </button>
          </Card>
        </motion.div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        items={items}
        onSuccess={handleCheckoutSuccess}
      />
      <CheckoutModal
        open={!!payOpen}
        onOpenChange={(v) => !v && setPayOpen(null)}
        items={payNowItems}
        standalone
        onSuccess={handleCheckoutSuccess}
      />
    </div>
  );
};

/* ─────────────── SUB-COMPONENTS ─────────────── */

const StatCard = ({
  label,
  value,
  i = 0,
  highlight = false,
}: {
  label: string;
  value: React.ReactNode;
  i?: number;
  highlight?: boolean;
}) => (
  <motion.div variants={fade} initial="hidden" animate="show" custom={i}>
    <Card
      className={cn(
        "p-5 h-full",
        highlight && "bg-gradient-to-br from-print-red/8 to-print-orange/8 border-print-orange/25",
      )}
    >
      <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-2">{label}</p>
      <p className={cn("font-modern-display text-3xl", highlight ? "text-print-red" : "text-ink")}>
        {value}
      </p>
    </Card>
  </motion.div>
);

const LineupSkeleton = ({ count = 3 }: { count?: number }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <div
        key={i}
        className="p-4 md:p-5 flex flex-col md:flex-row gap-4 rounded-[18px] border border-ink/12 bg-paper animate-pulse"
      >
        <div className="h-24 w-24 md:h-20 md:w-20 rounded-2xl bg-ink/5 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 bg-ink/5 rounded" />
          <div className="h-6 w-2/3 bg-ink/5 rounded" />
          <div className="h-3 w-20 bg-ink/5 rounded" />
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 w-32 bg-ink/5 rounded-full" />
          <div className="h-10 w-20 bg-ink/5 rounded" />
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
  <div className="w-full text-center py-16 rounded-[18px] border border-ink/12 bg-ink/[0.02]">
    <Icon className="h-12 w-12 text-ink/20 mx-auto mb-4" />
    <h3 className="font-modern-display text-2xl text-ink mb-2">{title}</h3>
    <p className="text-ink/55 text-sm mb-6 max-w-md mx-auto">{description}</p>
    <Link
      to={ctaLink}
      className="inline-flex items-center gap-2 bg-gradient-to-br from-print-red to-print-orange text-paper px-6 py-2.5 rounded-full font-medium text-sm hover:brightness-105 transition-all"
    >
      {ctaText}
      <ArrowRight className="h-4 w-4" />
    </Link>
  </div>
);

export default Lineup;
