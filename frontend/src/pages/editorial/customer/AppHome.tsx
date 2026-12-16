import { Link } from "react-router-dom";
import { useEditorial } from "@/hooks/use-editorial";
import { ReactNode, useState } from "react";
import useSWR from "swr";
import { toast } from "@/hooks/use-toast";
import { homeApi, type IPlatformMetric, type AppCategory, type TopProvider } from "@/lib/api/";
import {
  AlertCircle,
  ArrowRight,
  Zap,
  Search,
  RefreshCw,
  Sparkles,
  UtensilsCrossed,
  Coffee,
  ShoppingCart,
  Car,
  Film,
} from "lucide-react";

/* ───────────────────────────────────────────
   KEYS & FETCHERS
   ─────────────────────────────────────────── */

const KEYS = {
  TOP_PROVIDERS: "/top-providers",
  CATEGORIES: "/categories",
  PLATFORM_METRICS: "/platform-metrics",
} as const;

const fetchers = {
  [KEYS.TOP_PROVIDERS]: async (): Promise<TopProvider[]> => {
    const res = await homeApi.getTopProviders();
    return res.data;
  },

  [KEYS.CATEGORIES]: async (): Promise<AppCategory[]> => {
    const res = await homeApi.getCategories();
    return res.data;
  },

  [KEYS.PLATFORM_METRICS]: async (): Promise<IPlatformMetric> => {
    const res = await homeApi.getPlatformMetrics();
    return res.data;
  },
};

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  utensilscrossed: UtensilsCrossed,
  coffee: Coffee,
  shoppingcart: ShoppingCart,
  car: Car,
  film: Film,
  sparkles: Sparkles,
};

/* ───────────────────────────────────────────
   HELPERS & UTILS
   ─────────────────────────────────────────── */

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/* ───────────────────────────────────────────
   SKELETONS
   ─────────────────────────────────────────── */

const Skeleton = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse bg-ink/10 ${className}`} />
);

const PlatformMetricsSkeleton = () => (
  <section className="mb-12 pb-8 border-b-2 border-ink">
    <header className="mb-6 pb-3 border-b-2 border-ink flex items-baseline justify-between">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-3 w-20" />
    </header>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="border-2 border-ink bg-card px-4 py-3">
          <Skeleton className="h-3 w-24 mb-2" />
          <Skeleton className="h-8 w-32" />
        </div>
      ))}
    </div>
  </section>
);

const TopProvidersSkeleton = () => (
  <>
    {[...Array(5)].map((_, i) => (
      <div key={i} className="border-2 border-ink/20 bg-card px-4 py-3">
        <Skeleton className="h-6 w-3/4 mb-2" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    ))}
  </>
);

const CategoriesSkeleton = () => (
  <>
    {[...Array(6)].map((_, i) => (
      <div key={i} className="aspect-[4/3] border-2 border-ink/20 flex items-center justify-center">
        <Skeleton className="h-4 w-2/3" />
      </div>
    ))}
  </>
);

/* ───────────────────────────────────────────
   EMPTY STATE
   ─────────────────────────────────────────── */

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  ctaText?: string;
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
  <div className="w-full text-center py-10 px-4 border-2 border-dashed border-ink/20 bg-paper-deep/30">
    <Icon className="h-10 w-10 text-ink/30 mx-auto mb-3" />
    <h3 className="font-editorial text-lg text-ink mb-1">{title}</h3>
    <p className="text-ink/60 font-mono-display text-xs uppercase tracking-wider mb-5">
      {description}
    </p>
    {ctaText &&
      (ctaLink ? (
        <Link
          to={ctaLink}
          className="inline-flex items-center gap-2 bg-print-red text-paper px-5 py-2.5 border-2 border-print-red font-mono-display text-xs uppercase tracking-wider hover:bg-ink hover:border-ink transition-colors"
        >
          {ctaText}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <button
          onClick={onCtaClick}
          className="inline-flex items-center gap-2 bg-print-red text-paper px-5 py-2.5 border-2 border-print-red font-mono-display text-xs uppercase tracking-wider hover:bg-ink hover:border-ink transition-colors"
        >
          {ctaText}
          <RefreshCw className="h-4 w-4" />
        </button>
      ))}
  </div>
);

/* ───────────────────────────────────────────
   PROVIDER ITEM & WRAPPER
   ─────────────────────────────────────────── */

interface ProviderWrapperProps {
  item: TopProvider;
  enableNavigation?: boolean;
  children: ReactNode;
}

const ProviderWrapper = ({ item, enableNavigation = true, children }: ProviderWrapperProps) => {
  const { pathFor } = useEditorial();
  const className =
    "group flex items-center gap-3 border-2 border-ink bg-card px-4 py-3 hover:bg-ink hover:text-paper transition-colors";

  return enableNavigation ? (
    <Link to={pathFor(`/app/provider/${item.id}`)} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
};

const TopProviderItem = ({ item, index }: { item: TopProvider; index: number }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <ProviderWrapper item={item} enableNavigation={true}>
      {/* Logo/Initials */}
      <div className="h-10 w-10 rounded-full border border-ink/20 bg-ink/5 flex items-center justify-center shrink-0 group-hover:bg-paper/10 group-hover:border-paper/20">
        {item.logoUrl && !imgError ? (
          <img
            src={item.logoUrl}
            alt={item.providerName}
            className="h-10 w-10 rounded-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <span className="text-xs font-bold text-ink/60 group-hover:text-paper/60">
            {getInitials(item.providerName)}
          </span>
        )}
      </div>

      {/* Provider info */}
      <div className="flex-1 min-w-0">
        <p className="font-editorial text-lg text-ink group-hover:text-paper truncate">
          {item.providerName}
        </p>
        <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground group-hover:text-paper/80 truncate">
          {item.services?.[0] ?? "Service"}
          {item.services?.length > 1 && ` +${item.services.length - 1}`}
        </p>
      </div>

      {/* Rank */}
      <span className="font-mono-display text-[10px] uppercase tracking-widest text-muted-foreground group-hover:text-paper shrink-0">
        #{String(index + 1).padStart(2, "0")}
      </span>
    </ProviderWrapper>
  );
};

/* ───────────────────────────────────────────
   APP HOME COMPONENT
   ─────────────────────────────────────────── */

const CategoriesGrid = ({ categories }: { categories: AppCategory[] }) => {
  const { pathFor } = useEditorial();
  const [visibleCount, setVisibleCount] = useState(6);
  const visibleCategories = categories.slice(0, visibleCount);
  const hasMore = visibleCount < categories.length;

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {visibleCategories.map((cat, i) => {
          const rawKey = cat.iconName ?? cat.name;
          const iconKey = rawKey.toLowerCase().replace(/[^a-z0-9]/g, "");
          const Icon = CATEGORY_ICONS[iconKey] ?? Sparkles;
          return (
            <Link
              key={`${cat.name}-${i}`}
              to={pathFor(`/app/services?category=${encodeURIComponent(cat.name)}`)}
              className={`aspect-[4/3] border-2 border-ink flex flex-col items-center justify-center gap-2 p-2 font-mono-display text-xs uppercase tracking-[0.15em] transition-colors ${
                i % 3 === 0
                  ? "bg-print-red text-paper hover:bg-ink"
                  : i % 3 === 1
                    ? "bg-print-orange text-ink hover:bg-ink hover:text-paper"
                    : "bg-card text-ink hover:bg-ink hover:text-paper"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="text-center truncate max-w-full px-1">{cat.name}</span>
            </Link>
          );
        })}
      </div>
      {hasMore && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => Math.min(count + 6, categories.length))}
          className="mt-4 border-2 border-ink px-4 py-2 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:bg-ink hover:text-paper transition-colors"
        >
          Load more categories
        </button>
      )}
    </>
  );
};

const AppHome = () => {
  const { pathFor } = useEditorial();
  const [query, setQuery] = useState("");

  const {
    data: topProviders = [],
    error: providersError,
    isLoading: providersLoading,
  } = useSWR<TopProvider[]>(KEYS.TOP_PROVIDERS, fetchers[KEYS.TOP_PROVIDERS], {
    onError: (err) =>
      toast.error({
        title: "Failed to load top providers",
        description: err.message || "Try refreshing",
      }),
    revalidateOnFocus: false,
  });

  const {
    data: categories = [],
    error: categoriesError,
    isLoading: categoriesLoading,
  } = useSWR<AppCategory[]>(KEYS.CATEGORIES, fetchers[KEYS.CATEGORIES], {
    onError: (err) =>
      toast.error({
        title: "Failed to load categories",
        description: err.message || "Try refreshing",
      }),
    revalidateOnFocus: false,
  });

  const {
    data: platformMetrics,
    error: metricsError,
    isLoading: metricsLoading,
  } = useSWR<IPlatformMetric>(KEYS.PLATFORM_METRICS, fetchers[KEYS.PLATFORM_METRICS], {
    onError: (err) =>
      toast.error({
        title: "Failed to load platform metrics",
        description: err.message || "Try refreshing",
      }),
    revalidateOnFocus: false,
  });

  const hasAllFailed = providersError && categoriesError && metricsError;

  if (hasAllFailed) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <EmptyState
          icon={AlertCircle}
          title="Could not load home"
          description="Something went wrong fetching your data"
          ctaText="Retry Page"
          onCtaClick={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Hero Section with Search & Voucher Action */}
      <div className="relative border-2 border-ink p-8 md:p-10 mb-12 bg-card overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex-1">
            <span className="inline-flex items-center gap-1.5 border border-ink/20 bg-ink/5 px-3 py-1 font-mono-display text-[10px] uppercase tracking-wider text-ink/70">
              <Zap className="h-3 w-3" />
              Welcome back
            </span>

            <h1 className="font-editorial mt-4 text-4xl md:text-5xl text-ink leading-[1.1]">
              Ready to redeem?
            </h1>

            <p className="mt-2 text-ink/60 font-mono-display text-xs uppercase tracking-wider mb-5">
              Pick a vendor or browse services.
            </p>

            <form
              action={pathFor("/app/search")}
              className="relative max-w-md"
              onSubmit={(e) => {
                if (!query.trim()) e.preventDefault();
              }}
            >
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
              <input
                name="q"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search providers, services..."
                className="w-full pl-10 pr-4 py-2.5 border-2 border-ink bg-paper text-ink font-mono-display text-xs placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-ink"
              />
            </form>
          </div>

          <Link
            to={pathFor("/app/voucher")}
            className="inline-flex items-center gap-2 bg-print-red text-paper px-6 py-3 border-2 border-print-red font-mono-display text-xs uppercase tracking-wider hover:bg-ink hover:border-ink transition-all shrink-0"
          >
            Buy voucher
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Background Texture/Pattern */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle at 2px 2px, black 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* Platform Metrics Section */}
      <section className="mb-12 pb-8 border-b-2 border-ink">
        <header className="mb-6 pb-3 border-b-2 border-ink flex items-baseline justify-between">
          <h2 className="font-editorial text-2xl text-ink">Platform Metrics</h2>

          {platformMetrics?.weekIdentifier && (
            <span className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Week {platformMetrics.weekIdentifier}
            </span>
          )}
        </header>

        {metricsLoading ? (
          <PlatformMetricsSkeleton />
        ) : metricsError ? (
          <EmptyState
            icon={AlertCircle}
            title="Couldn't load metrics"
            description="We had trouble fetching platform stats"
            ctaText="Retry"
            onCtaClick={() => window.location.reload()}
          />
        ) : platformMetrics ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Active Users */}
              <div className="border-2 border-ink bg-card px-4 py-3">
                <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  Active Users
                </p>
                <p className="font-editorial text-2xl text-ink">
                  {platformMetrics.activeUsersCount?.toLocaleString() ?? "N/A"}
                </p>
              </div>

              {/* Total Revenue */}
              <div className="border-2 border-ink bg-card px-4 py-3">
                <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  Total Revenue
                </p>
                <p className="font-editorial text-2xl text-ink">
                  ₦{(platformMetrics.totalRevenue ?? 0).toLocaleString()}
                </p>
              </div>

              {/* System Status */}
              <div className="border-2 border-ink bg-card px-4 py-3">
                <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  System Status
                </p>
                <p
                  className={`font-editorial text-2xl capitalize ${
                    platformMetrics.systemHealthStatus?.toLowerCase() === "healthy"
                      ? "text-green-600"
                      : "text-print-orange"
                  }`}
                >
                  {platformMetrics.systemHealthStatus ?? "Unknown"}
                </p>
              </div>
            </div>

            {/* Top Providers & Trending Services Breakdown */}
            {((platformMetrics.topProviders?.length ?? 0) > 0 ||
              (platformMetrics.mostOrderedServices?.length ?? 0) > 0) && (
              <div className="border-2 border-ink bg-card p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                {platformMetrics.topProviders?.length ? (
                  <div>
                    <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
                      Top Providers
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {platformMetrics.topProviders.map((p) => (
                        <span
                          key={p.id}
                          className="border border-ink bg-paper px-2.5 py-1 font-mono-display text-[10px] uppercase text-ink"
                        >
                          {p.providerName}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {platformMetrics.mostOrderedServices?.length ? (
                  <div>
                    <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
                      Trending Services
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {platformMetrics.mostOrderedServices.map((s) => (
                        <span
                          key={s}
                          className="border border-print-orange bg-print-orange/10 px-2.5 py-1 font-mono-display text-[10px] uppercase text-ink"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="No metrics available"
            description="Platform stats will show up here"
          />
        )}
      </section>

      {/* Main Grid: Top Providers & Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-0 md:divide-x-2 md:divide-ink">
        {/* Top Providers Section */}
        <section className="md:pr-10">
          <header className="mb-6 pb-3 border-b-2 border-ink flex items-baseline justify-between">
            <h2 className="font-editorial text-3xl text-ink">Hot this week</h2>

            <span className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {!providersLoading ? `${topProviders.length} Vendors` : "Pg. 01"}
            </span>
          </header>

          <div className="space-y-3">
            {providersLoading ? (
              <TopProvidersSkeleton />
            ) : providersError ? (
              <EmptyState
                icon={AlertCircle}
                title="Couldn't load providers"
                description="Failed to fetch top providers"
                ctaText="Retry"
                onCtaClick={() => window.location.reload()}
              />
            ) : topProviders.length > 0 ? (
              topProviders.map((item, i) => <TopProviderItem key={item.id} item={item} index={i} />)
            ) : (
              <EmptyState
                icon={Sparkles}
                title="No top providers"
                description="Top providers will appear here once active"
                ctaText="Browse all services"
                ctaLink={pathFor("/app/services")}
              />
            )}
          </div>
        </section>

        {/* Categories Section */}
        <section className="md:pl-10">
          <header className="mb-6 pb-3 border-b-2 border-ink flex items-baseline justify-between">
            <h2 className="font-editorial text-3xl text-ink">Category</h2>

            <span className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Pg. 02
            </span>
          </header>

          {categoriesLoading ? (
            <div className="grid grid-cols-2 gap-3">
              <CategoriesSkeleton />
            </div>
          ) : categoriesError ? (
            <EmptyState
              icon={AlertCircle}
              title="Couldn't load categories"
              description="Failed to fetch categories"
              ctaText="Retry"
              onCtaClick={() => window.location.reload()}
            />
          ) : categories.length > 0 ? (
            <CategoriesGrid categories={categories} />
          ) : (
            <EmptyState
              icon={Sparkles}
              title="No categories"
              description="Categories will appear here once set up"
              ctaText="View all services"
              ctaLink={pathFor("/app/services")}
            />
          )}
        </section>
      </div>
    </div>
  );
};

export default AppHome;
