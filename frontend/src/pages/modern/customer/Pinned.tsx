import { getVendorBusinessName } from "@/lib/api/service.api";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import useSWR, { useSWRConfig } from "swr";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CreditCard,
  Minus,
  PinOff,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";

import { Card, Pill, SectionHeader } from "@/components/modern/UI";
import CheckoutModal from "@/components/modern/CheckoutModal";
import { cn, errorMessage } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import {
  cartApi,
  serviceApi,
  wishlistApi,
  type ICartItem,
  type IWishlistItem,
  type Service,
} from "@/lib/api/";

/* ───────────────────────────────────────────
   KEYS & FETCHERS
   ─────────────────────────────────────────── */

const KEYS = {
  SERVICES: "customer/services",
  CART: "customer/cart",
  WISHLIST: "customer/wishlist",
  PROFILE: "profile",
  MINE: "subs/me",
} as const;

const SWR_OPTS = { revalidateOnFocus: false } as const;

const fetchServices = () => serviceApi.listServices().then((r) => r.data.services || []);
const fetchCart = () => cartApi.getCart().then((r) => r.data.cart || []);
const fetchWishlist = () => wishlistApi.getWishlist().then((r) => r.data.wishlist || []);

/* ───────────────────────────────────────────
   ANIMATION
   ─────────────────────────────────────────── */

const fade: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.05 },
  }),
};

/* ───────────────────────────────────────────
   PAGE
   ─────────────────────────────────────────── */

const Pinned = () => {
  const { mutate: globalMutate } = useSWRConfig();

  const [payOpen, setPayOpen] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price-low" | "price-high">("newest");
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());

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
    data: wishlist = [],
    error: wishlistError,
    isLoading: wishlistLoading,
    mutate: mutateWishlist,
  } = useSWR<IWishlistItem[]>(KEYS.WISHLIST, fetchWishlist, {
    ...SWR_OPTS,
    onError: (err) =>
      toast.error({ title: "Failed to load pinned", description: err.message || "Try refreshing" }),
  });

  const { data: cart = [], mutate: mutateCart } = useSWR<ICartItem[]>(
    KEYS.CART,
    fetchCart,
    SWR_OPTS,
  );

  const wishlistSet = useMemo(() => new Set(wishlist.map((w) => w.id)), [wishlist]);
  const cartMap = useMemo(
    () =>
      cart.reduce<Record<string, number>>((acc, item) => {
        acc[item.id] = Math.max(0, item.qty);
        return acc;
      }, {}),
    [cart],
  );

  const items = useMemo(() => offers.filter((o) => wishlistSet.has(o._id)), [offers, wishlistSet]);

  const categories = useMemo(() => {
    const set = new Set(items.map((i) => i.category));
    return ["All", ...Array.from(set)];
  }, [items]);

  useEffect(() => {
    if (!categories.includes(activeCat)) setActiveCat("All");
  }, [categories, activeCat]);

  const filtered = useMemo(() => {
    let result = activeCat === "All" ? items : items.filter((i) => i.category === activeCat);

    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          getVendorBusinessName(i.vendorBusinessId, "").toLowerCase().includes(q),
      );
    }
    if (sortBy === "price-low") return [...result].sort((a, b) => a.priceNaira - b.priceNaira);
    if (sortBy === "price-high") return [...result].sort((a, b) => b.priceNaira - a.priceNaira);
    return result;
  }, [items, activeCat, query, sortBy]);

  const totals = useMemo(() => {
    const sum = items.reduce((s, i) => s + i.priceNaira, 0);
    const vendors = new Set(items.map((i) => getVendorBusinessName(i.vendorBusinessId, "—"))).size;
    return { sum, vendors };
  }, [items]);

  /* ─────── ACTIONS ─────── */

  const handleUnpin = useCallback(
    async (id: string, name: string) => {
      if (updatingItems.has(id)) return;

      const prev = wishlist;
      setUpdatingItems((prev) => new Set(prev).add(id));
      mutateWishlist(
        wishlist.filter((w) => w.id !== id),
        false,
      );

      try {
        const res = await wishlistApi.removeFromWishlist(id);
        mutateWishlist(res.data.wishlist, false);
        toast.success({ title: "Unpinned", description: name });
      } catch (err: unknown) {
        mutateWishlist(prev, false);
        toast.error({ title: "Failed", description: errorMessage(err, "Try again") });
      } finally {
        setUpdatingItems((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    },
    [wishlist, mutateWishlist, updatingItems],
  );

  const handleClear = async () => {
    if (!items.length) return;
    const prev = wishlist;
    mutateWishlist([], false);
    try {
      await wishlistApi.clearWishlist();
      toast.success({ title: "Pinned cleared" });
    } catch (err: unknown) {
      mutateWishlist(prev, false);
      toast.error({ title: "Failed", description: errorMessage(err, "Try again") });
    }
  };

  const handleMoveToLineup = useCallback(
    async (service: Service) => {
      if (updatingItems.has(service._id)) return;

      const existing = cart.find((c) => c.id === service._id);
      const nextQty = (existing?.qty ?? 0) + 1;
      const optimisticCart: ICartItem[] = existing
        ? cart.map((c) => (c.id === service._id ? { ...c, qty: nextQty } : c))
        : [...cart, { id: service._id, qty: 1 } as ICartItem];

      setUpdatingItems((prev) => new Set(prev).add(service._id));
      mutateCart(optimisticCart, false);

      try {
        if (existing) {
          await cartApi.updateCartItem(service._id, nextQty);
        } else {
          await cartApi.addToCart(service._id, 1);
        }
        mutateCart();
        toast.success({ title: "Added to Lineup", description: service.name });
      } catch (err: unknown) {
        mutateCart(cart, false);
        toast.error({ title: "Failed", description: errorMessage(err, "Try again") });
      } finally {
        setUpdatingItems((prev) => {
          const next = new Set(prev);
          next.delete(service._id);
          return next;
        });
      }
    },
    [cart, mutateCart, updatingItems],
  );

  const handleCheckoutSuccess = async () => {
    await Promise.all([
      globalMutate(KEYS.CART),
      globalMutate(KEYS.PROFILE),
      globalMutate(KEYS.MINE),
    ]);
    setPayOpen(null);
  };

  const currentPayItem = payOpen ? items.find((i) => i._id === payOpen) : null;
  const payNowItems = currentPayItem
    ? [{ ...currentPayItem, qty: cartMap[currentPayItem._id] || 1 }]
    : [];

  const activeFilters =
    (query.trim() ? 1 : 0) + (sortBy !== "newest" ? 1 : 0) + (activeCat !== "All" ? 1 : 0);
  const isLoading = offersLoading || wishlistLoading;
  const hasError = offersError || wishlistError;

  /* ─────── ERROR ─────── */

  if (hasError && !isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
        <EmptyState
          icon={AlertCircle}
          title="Could not load pinned"
          description="Something went wrong fetching your saved services"
          ctaText="Refresh Page"
          onCtaClick={() => window.location.reload()}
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
        <div className="relative overflow-hidden rounded-[24px] p-7 md:p-10 mb-12 text-paper bg-gradient-to-br from-print-orange to-print-red">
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
                <Bookmark className="h-3 w-3" />
                For later
              </span>
              <h1 className="font-modern-display mt-4 text-4xl md:text-5xl tracking-tight leading-[1.05]">
                Pinned
              </h1>
              <p className="mt-2 text-paper/85 text-sm max-w-lg">
                A quiet shelf of services you've saved. Move any of them into your Lineup when the
                moment is right.
              </p>
            </div>

            {items.length > 0 && (
              <Link
                to="/app/lineup"
                className="inline-flex items-center gap-2 rounded-full bg-paper text-ink px-5 py-2.5 text-sm font-semibold hover:bg-paper/90 transition-colors shrink-0"
              >
                <Sparkles className="h-4 w-4" />
                Go to Lineup
              </Link>
            )}
          </div>
        </div>
      </motion.div>

      {/* STATS */}
      <section className="mb-10">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
          <StatCard label="Pinned" value={items.length} i={0} />
          <StatCard label="Vendors" value={totals.vendors} i={1} />
          <StatCard
            label="If you redeemed all"
            value={`₦${totals.sum.toLocaleString("en-NG")}`}
            i={2}
            highlight
          />
        </div>
      </section>

      <SectionHeader
        eyebrow="Bookmarked"
        title={items.length ? "Saved shelf" : "Nothing pinned"}
        meta={items.length ? `${items.length} saved` : undefined}
      />

      {/* CONTROLS */}
      {items.length > 0 && (
        <div className="mb-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-ink/40" />
            <input
              type="text"
              placeholder="Search pinned..."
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
                  setActiveCat("All");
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
              <PinOff className="h-3.5 w-3.5" /> Unpin all
            </button>
          </div>

          {/* CATEGORY BAR */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setActiveCat(c)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all",
                  activeCat === c
                    ? "bg-ink text-paper shadow-[0_8px_18px_-10px_hsl(var(--ink)/0.5)]"
                    : "bg-ink/[0.04] text-ink/70 hover:bg-ink/[0.08]",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <PinnedCardSkeleton count={6} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing pinned yet"
          description="Pin any service you're curious about and revisit it here, no pressure to act now"
          ctaText="Explore Offers"
          ctaLink="/app/services"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 rounded-[18px] border border-ink/12 bg-ink/[0.02]">
          <p className="font-modern-display text-lg text-ink mb-2">No matches</p>
          <p className="text-ink/55 text-sm">Try another category or clear filters</p>
        </div>
      ) : (
        <AnimatePresence mode="popLayout">
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item, i) => {
              const vendorName = getVendorBusinessName(item.vendorBusinessId, "");
              const inLineup = cartMap[item._id] ?? 0;
              const isUpdating = updatingItems.has(item._id);

              return (
                <motion.li
                  key={item._id}
                  layout
                  variants={fade}
                  initial="hidden"
                  animate="show"
                  exit={{ opacity: 0, scale: 0.96 }}
                  custom={i}
                >
                  <Card className="p-0 overflow-hidden h-full flex flex-col group">
                    {/* IMAGE */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-ink/[0.04]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center font-modern-display text-4xl text-ink/20 italic">
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <button
                        onClick={() => handleUnpin(item._id, item.name)}
                        disabled={isUpdating}
                        className="absolute top-3 right-3 h-10 w-10 rounded-full bg-paper/90 backdrop-blur flex items-center justify-center text-ink hover:bg-print-red hover:text-paper transition-all disabled:opacity-50"
                        aria-label={`Unpin ${item.name}`}
                        title="Unpin"
                      >
                        <PinOff className="h-4 w-4" />
                      </button>
                      <div className="absolute top-3 left-3">
                        <Pill tone="ink" className="bg-paper/90 backdrop-blur">
                          {item.category}
                        </Pill>
                      </div>
                      {inLineup > 0 && (
                        <div className="absolute bottom-3 left-3">
                          <Pill tone="green" className="backdrop-blur">
                            In Lineup · ×{inLineup}
                          </Pill>
                        </div>
                      )}
                    </div>

                    {/* BODY */}
                    <div className="p-5 flex flex-col gap-3 flex-1">
                      <div>
                        <Link
                          to={`/app/readmore/${item._id}`}
                          className="font-modern-display text-xl md:text-2xl leading-tight text-ink hover:text-print-red transition-colors"
                        >
                          {item.name}
                        </Link>
                        {vendorName && (
                          <p className="mt-1 text-[11px] font-medium text-ink/45 uppercase tracking-wider truncate">
                            via {vendorName}
                          </p>
                        )}
                      </div>

                      <div className="flex items-baseline justify-between">
                        <p className="font-modern-display text-xl text-print-red tabular-nums">
                          ₦{item.priceNaira.toLocaleString("en-NG")}
                        </p>
                        <span className="text-[10px] text-ink/40 uppercase tracking-wider">
                          / unit
                        </span>
                      </div>

                      <div className="flex gap-2 mt-auto">
                        <button
                          onClick={() => handleMoveToLineup(item)}
                          disabled={isUpdating}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-ink text-paper hover:bg-ink/90 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50"
                        >
                          {inLineup > 0 ? (
                            <>
                              <Plus className="h-3.5 w-3.5" /> One more
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" /> To Lineup
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => setPayOpen(item._id)}
                          disabled={isUpdating}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-br from-print-red to-print-orange text-paper h-11 w-11 hover:brightness-105 transition-all disabled:opacity-50"
                          aria-label={`Redeem ${item.name} now`}
                          title="Redeem now"
                        >
                          <CreditCard className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                </motion.li>
              );
            })}
          </ul>
        </AnimatePresence>
      )}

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
        highlight && "bg-gradient-to-br from-print-orange/8 to-print-red/8 border-print-orange/25",
      )}
    >
      <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-2">{label}</p>
      <p className={cn("font-modern-display text-3xl", highlight ? "text-print-red" : "text-ink")}>
        {value}
      </p>
    </Card>
  </motion.div>
);

const PinnedCardSkeleton = ({ count = 6 }: { count?: number }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <div
        key={i}
        className="rounded-[18px] border border-ink/12 bg-paper overflow-hidden animate-pulse"
      >
        <div className="aspect-[4/3] bg-ink/5 relative">
          <div className="absolute top-3 right-3 h-10 w-10 rounded-full bg-ink/10" />
          <div className="absolute top-3 left-3 h-6 w-16 rounded-full bg-ink/10" />
        </div>
        <div className="p-5 space-y-3">
          <div className="h-6 w-3/4 bg-ink/5 rounded" />
          <div className="h-3 w-1/2 bg-ink/5 rounded" />
          <div className="flex gap-2">
            <div className="flex-1 h-11 rounded-full bg-ink/5" />
            <div className="h-11 w-11 rounded-full bg-ink/5" />
          </div>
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
  ctaLink?: string;
  onCtaClick?: () => void;
}

const EmptyState = ({
  icon: Icon,
  title,
  description,
  ctaText,
  ctaLink,
  onCtaClick,
}: EmptyStateProps) => (
  <div className="w-full text-center py-16 rounded-[18px] border border-ink/12 bg-ink/[0.02]">
    <Icon className="h-12 w-12 text-ink/20 mx-auto mb-4" />
    <h3 className="font-modern-display text-2xl text-ink mb-2">{title}</h3>
    <p className="text-ink/55 text-sm mb-6 max-w-md mx-auto">{description}</p>
    {ctaLink ? (
      <Link
        to={ctaLink}
        className="inline-flex items-center gap-2 bg-gradient-to-br from-print-orange to-print-red text-paper px-6 py-2.5 rounded-full font-medium text-sm hover:brightness-105 transition-all"
      >
        {ctaText}
        <ArrowRight className="h-4 w-4" />
      </Link>
    ) : (
      <button
        onClick={onCtaClick}
        className="inline-flex items-center gap-2 bg-gradient-to-br from-print-orange to-print-red text-paper px-6 py-2.5 rounded-full font-medium text-sm hover:brightness-105 transition-all"
      >
        {ctaText}
        <ArrowRight className="h-4 w-4" />
      </button>
    )}
  </div>
);

export default Pinned;
