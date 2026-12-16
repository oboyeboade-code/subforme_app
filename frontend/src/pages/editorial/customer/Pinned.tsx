import { getVendorBusinessName } from "@/lib/api/service.api";
import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import useSWR, { useSWRConfig } from "swr";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CreditCard,
  PinOff,
  Plus,
  Search,
  Sparkles,
  X,
  Zap,
} from "lucide-react";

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
      <div className="max-w-6xl mx-auto px-6 py-10">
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
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* HERO BANNER */}
      <div className="relative border-2 border-ink p-8 md:p-10 mb-12 bg-card overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 border border-ink/20 bg-ink/5 px-3 py-1 font-mono-display text-[10px] uppercase tracking-wider text-ink/70">
              <Bookmark className="h-3 w-3" />
              For later
            </span>
            <h1 className="font-editorial mt-3 text-3xl md:text-5xl text-ink leading-[1.05]">
              Pinned
            </h1>
            <p className="mt-2 text-ink/60 font-mono-display text-[10px] uppercase tracking-wider max-w-lg">
              A quiet shelf of services you've saved. Move any of them into your Lineup when the
              moment is right.
            </p>
          </div>

          {items.length > 0 && (
            <Link
              to="/editorial/app/lineup"
              className="inline-flex items-center gap-2 border-2 border-ink bg-print-orange text-ink px-5 py-3 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:bg-ink hover:text-paper transition-colors shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              Go to Lineup
            </Link>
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
        <SectionHeader eyebrow="Overview" title="Shelf Summary" pageNum="Pg. 01" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <EdStat label="Pinned" value={items.length} icon={Bookmark} />
          <EdStat label="Vendors" value={totals.vendors} icon={Zap} />
          <EdStat
            label="Redeem All Total"
            value={`₦${totals.sum.toLocaleString("en-NG")}`}
            icon={CreditCard}
            highlight
          />
        </div>
      </section>

      {/* SECTION HEADER */}
      <SectionHeader
        eyebrow="Bookmarked"
        title={items.length ? "Saved shelf" : "Nothing pinned"}
        pageNum="Pg. 02"
        meta={
          items.length ? (
            <span className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {items.length} saved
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
              placeholder="Search pinned..."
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
                    setActiveCat("All");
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
              <PinOff className="h-3.5 w-3.5" /> Unpin all
            </button>
          </div>

          {/* CATEGORY BAR */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setActiveCat(c)}
                className={cn(
                  "shrink-0 px-3 py-1.5 border-2 border-ink font-mono-display text-[10px] uppercase tracking-wider transition-colors",
                  activeCat === c ? "bg-ink text-paper" : "bg-card text-ink hover:bg-paper",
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <PinnedCardSkeleton count={6} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing pinned yet"
          description="Pin any service you're curious about and revisit it here, no pressure to act now"
          ctaText="Explore Offers"
          ctaLink="/editorial/app/services"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-ink/20 bg-paper-deep/30">
          <p className="font-editorial text-xl text-ink mb-1">No matches found</p>
          <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground">
            Try another category or clear filters
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const vendorName = getVendorBusinessName(item.vendorBusinessId, "");
            const inLineup = cartMap[item._id] ?? 0;
            const isUpdating = updatingItems.has(item._id);

            return (
              <li key={item._id} className="h-full">
                <div className="border-2 border-ink bg-card p-0 h-full flex flex-col justify-between">
                  {/* IMAGE / THUMBNAIL AREA */}
                  <div>
                    <div className="relative aspect-[4/3] border-b-2 border-ink bg-print-orange/20 overflow-hidden group">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center font-editorial italic text-4xl text-ink/30">
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}

                      <button
                        onClick={() => handleUnpin(item._id, item.name)}
                        disabled={isUpdating}
                        className="absolute top-3 right-3 h-9 w-9 border-2 border-ink bg-paper flex items-center justify-center text-ink hover:bg-print-red hover:text-white transition-colors disabled:opacity-50"
                        aria-label={`Unpin ${item.name}`}
                        title="Unpin"
                      >
                        <PinOff className="h-4 w-4" />
                      </button>

                      <div className="absolute top-3 left-3">
                        <span className="font-mono-display text-[9px] uppercase tracking-wider border-2 border-ink px-2 py-0.5 bg-paper text-ink">
                          {item.category}
                        </span>
                      </div>

                      {inLineup > 0 && (
                        <div className="absolute bottom-3 left-3">
                          <span className="font-mono-display text-[9px] uppercase tracking-wider border-2 border-ink px-2 py-0.5 bg-print-orange text-ink font-bold">
                            In Lineup · ×{inLineup}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* BODY */}
                    <div className="p-5 space-y-2">
                      {vendorName && (
                        <p className="font-mono-display text-[9px] text-ink/50 uppercase tracking-wider truncate">
                          via {vendorName}
                        </p>
                      )}
                      <Link
                        to={`/editorial/app/readmore/${item._id}`}
                        className="block font-editorial text-2xl text-ink leading-tight hover:text-print-red transition-colors"
                      >
                        {item.name}
                      </Link>
                    </div>
                  </div>

                  {/* FOOTER */}
                  <div className="p-5 pt-0 space-y-4">
                    <div className="flex items-baseline justify-between border-t-2 border-ink/10 pt-3">
                      <p className="font-editorial text-2xl text-print-red tabular-nums">
                        ₦{item.priceNaira.toLocaleString("en-NG")}
                      </p>
                      <span className="font-mono-display text-[9px] uppercase tracking-wider text-muted-foreground">
                        / unit
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleMoveToLineup(item)}
                        disabled={isUpdating}
                        className="flex-1 border-2 border-ink bg-paper text-ink hover:bg-ink hover:text-paper py-2.5 font-mono-display text-[10px] uppercase tracking-wider font-bold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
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
                        className="h-10 w-10 border-2 border-ink bg-print-red text-white flex items-center justify-center hover:bg-ink transition-colors disabled:opacity-50 shrink-0"
                        aria-label={`Redeem ${item.name} now`}
                        title="Redeem now"
                      >
                        <CreditCard className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* CHECKOUT MODAL */}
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

const PinnedCardSkeleton = ({ count = 6 }: { count?: number }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <div
        key={i}
        className="border-2 border-ink/20 bg-card overflow-hidden animate-pulse flex flex-col justify-between"
      >
        <div>
          <div className="aspect-[4/3] bg-ink/10 relative">
            <div className="absolute top-3 right-3 h-8 w-8 bg-ink/10" />
            <div className="absolute top-3 left-3 h-5 w-16 bg-ink/10" />
          </div>
          <div className="p-5 space-y-2">
            <div className="h-3 w-1/3 bg-ink/10" />
            <div className="h-6 w-3/4 bg-ink/10" />
          </div>
        </div>
        <div className="p-5 pt-0 space-y-3">
          <div className="h-6 w-1/2 bg-ink/10" />
          <div className="flex gap-2">
            <div className="flex-1 h-10 bg-ink/10" />
            <div className="h-10 w-10 bg-ink/10" />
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
  <div className="w-full text-center py-16 border-2 border-dashed border-ink/20 bg-paper-deep/30">
    <Icon className="h-12 w-12 text-ink/30 mx-auto mb-4" />
    <h3 className="font-editorial text-2xl text-ink mb-2">{title}</h3>
    <p className="text-ink/60 font-mono-display text-xs uppercase tracking-wider mb-6 max-w-md mx-auto">
      {description}
    </p>
    {ctaLink ? (
      <Link
        to={ctaLink}
        className="inline-flex items-center gap-2 bg-print-red text-white px-6 py-3 border-2 border-print-red font-mono-display text-xs uppercase tracking-wider hover:bg-print-red/90 transition-colors"
      >
        {ctaText}
        <ArrowRight className="h-4 w-4" />
      </Link>
    ) : (
      <button
        onClick={onCtaClick}
        className="inline-flex items-center gap-2 bg-print-red text-white px-6 py-3 border-2 border-print-red font-mono-display text-xs uppercase tracking-wider hover:bg-print-red/90 transition-colors"
      >
        {ctaText}
        <ArrowRight className="h-4 w-4" />
      </button>
    )}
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

export default Pinned;
