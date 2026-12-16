import { Link } from "react-router-dom";
import { motion, type Variants } from "framer-motion";
import useSWR from "swr";
import { useState } from "react";
import {
  ArrowRight,
  Zap,
  AlertCircle,
  UtensilsCrossed,
  Coffee,
  ShoppingCart,
  Car,
  Film,
  Sparkles,
  Search,
  RefreshCw,
} from "lucide-react";
import { homeApi, type IPlatformMetric, type TopProvider, type AppCategory } from "@/lib/api/";
import { toast } from "@/hooks/use-toast";
import { Card, Pill, SectionHeader } from "@/components/modern/UI";

/* ───────────────────────────────────────────
   KEYS & FETCHERS
   ─────────────────────────────────────────── */

const KEYS = {
  TOP_PROVIDERS: "/top-providers",
  CATEGORIES: "/categories",
  PLATFORM_METRICS: "/platform-metrics",
} as const;

const SWR_OPTS = { revalidateOnFocus: false } as const;

const fetchTopProviders = () => homeApi.getTopProviders().then((r) => r.data);
const fetchCategories = () => homeApi.getCategories().then((r) => r.data);
const fetchPlatformMetrics = () => homeApi.getPlatformMetrics().then((r) => r.data);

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
   CATEGORY ICON MAP
   ─────────────────────────────────────────── */

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  utensilscrossed: UtensilsCrossed,
  coffee: Coffee,
  shoppingcart: ShoppingCart,
  car: Car,
  film: Film,
  sparkles: Sparkles,
};

/* ───────────────────────────────────────────
   SKELETONS
   ─────────────────────────────────────────── */

const Skeleton = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse bg-ink/10 ${className}`} />
);

const TopProvidersSkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
    {Array.from({ length: 3 }, (_, i) => (
      <motion.div key={i} variants={fade} initial="hidden" animate="show" custom={i}>
        <Card className="p-0 overflow-hidden h-full">
          <Skeleton className="h-28 w-full" />
          <div className="p-5">
            <Skeleton className="h-6 w-3/4 mb-2" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </Card>
      </motion.div>
    ))}
  </div>
);

const CategoriesSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
    {Array.from({ length: 6 }, (_, i) => (
      <motion.div key={i} variants={fade} initial="hidden" animate="show" custom={i}>
        <Card className="p-0 aspect-square flex flex-col items-center justify-center gap-3">
          <Skeleton className="h-12 w-12 rounded-2xl" />
          <Skeleton className="h-4 w-16" />
        </Card>
      </motion.div>
    ))}
  </div>
);

const PlatformMetricsSkeleton = () => (
  <div className="space-y-5">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {Array.from({ length: 3 }, (_, i) => (
        <motion.div key={i} variants={fade} initial="hidden" animate="show" custom={i}>
          <Card className="p-5">
            <Skeleton className="h-3 w-1/3 mb-3" />
            <Skeleton className="h-9 w-1/2" />
          </Card>
        </motion.div>
      ))}
    </div>
    <motion.div variants={fade} initial="hidden" animate="show" custom={3}>
      <Card className="p-5">
        <Skeleton className="h-3 w-1/4 mb-4" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-20 rounded-full" />
          ))}
        </div>
      </Card>
    </motion.div>
  </div>
);

/* ───────────────────────────────────────────
   HELPERS
   ─────────────────────────────────────────── */

const HUE_VARIANTS = [
  "from-print-red/20 to-print-orange/20",
  "from-print-orange/20 to-print-green/20",
  "from-print-green/20 to-ink/20",
  "from-ink/20 to-print-red/20",
] as const;

function getHueGradient(name: string) {
  const hash = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return HUE_VARIANTS[hash % HUE_VARIANTS.length];
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/* ───────────────────────────────────────────
   EMPTY STATE
   ─────────────────────────────────────────── */

interface EmptyStateProps {
  icon: React.ElementType;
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
  <div className="w-full lg:col-span-full text-center py-12 2xl:py-8 rounded-[18px] border border-ink/12 bg-ink/[0.02]">
    <Icon className="h-12 w-12 text-ink/20 mx-auto mb-4" />
    <h3 className="font-modern-display text-lg text-ink mb-2">{title}</h3>
    <p className="text-ink/55 text-sm mb-6">{description}</p>
    {ctaText &&
      (ctaLink || onCtaClick) &&
      (ctaLink ? (
        <Link
          to={ctaLink}
          className="inline-flex items-center gap-2 bg-gradient-to-br from-print-red to-print-orange text-paper px-6 py-2.5 rounded-full font-medium text-sm hover:brightness-105 transition-all"
        >
          {ctaText}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : (
        <button
          onClick={onCtaClick}
          className="inline-flex items-center gap-2 bg-gradient-to-br from-print-red to-print-orange text-paper px-6 py-2.5 rounded-full font-medium text-sm hover:brightness-105 transition-all"
        >
          {ctaText}
          <RefreshCw className="h-4 w-4" />
        </button>
      ))}
  </div>
);

/* ───────────────────────────────────────────
   PROVIDER CARD
   ─────────────────────────────────────────── */

const TopProviderCard = ({ provider, index }: { provider: TopProvider; index: number }) => {
  const [imgError, setImgError] = useState(false);
  const [imgLoading, setImgLoading] = useState(true);

  return (
    <motion.div variants={fade} initial="hidden" animate="show" custom={index}>
      <Link
        to={`/app/provider/${provider.id}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-print-red rounded-[18px]"
      >
        <Card className="p-0 overflow-hidden h-full hover:shadow-soft transition-shadow">
          <div
            className={`h-28 bg-gradient-to-br ${getHueGradient(
              provider.providerName,
            )} flex items-center justify-center relative`}
          >
            {provider.logoUrl && !imgError ? (
              <>
                {imgLoading && <Skeleton className="h-16 w-16 rounded-full absolute" />}
                <img
                  src={provider.logoUrl}
                  alt={provider.providerName}
                  loading="lazy"
                  className="h-16 w-16 rounded-full object-cover border-2 border-paper"
                  onLoad={() => setImgLoading(false)}
                  onError={() => {
                    setImgError(true);
                    setImgLoading(false);
                  }}
                />
              </>
            ) : (
              <span className="font-modern-display text-5xl text-ink/45">
                {getInitials(provider.providerName)}
              </span>
            )}
            <div className="absolute top-3 right-3">
              <Pill tone="ink" className="bg-paper/90 text-ink border-paper/40 text-xs">
                #{String(index + 1).padStart(2, "0")}
              </Pill>
            </div>
          </div>

          <div className="p-5 space-y-3">
            <h3 className="font-modern-display text-xl text-ink truncate">
              {provider.providerName}
            </h3>

            {provider.services.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {provider.services.slice(0, 3).map((service, idx) => (
                  <Pill key={idx} tone="ink" className="text-xs">
                    {service}
                  </Pill>
                ))}
                {provider.services.length > 3 && (
                  <Pill tone="ink" className="text-xs">
                    +{provider.services.length - 3}
                  </Pill>
                )}
              </div>
            )}
          </div>
        </Card>
      </Link>
    </motion.div>
  );
};

/* ───────────────────────────────────────────
   SECTION: HERO
   ─────────────────────────────────────────── */

const HeroSection = () => {
  const [query, setQuery] = useState("");

  return (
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
          <div className="flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/15 backdrop-blur border border-paper/25 px-3 py-1 text-[11px] font-medium">
              <Zap className="h-3 w-3" />
              Welcome back
            </span>

            <h1 className="font-modern-display mt-4 text-4xl md:text-5xl tracking-tight leading-[1.05]">
              Ready to redeem?
            </h1>

            <p className="mt-2 text-paper/85 text-sm mb-5">Pick a vendor or browse services.</p>

            <form
              action="/app/search"
              className="relative max-w-md"
              onSubmit={(e) => {
                if (!query.trim()) e.preventDefault();
              }}
            >
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink/40" />
              <input
                name="q"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search providers, services..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full text-ink text-sm bg-paper placeholder:text-ink/40 focus:outline-none focus:ring-2 focus:ring-paper/60"
              />
            </form>
          </div>

          <Link
            to="/app/voucher"
            aria-label="Buy voucher"
            className="inline-flex items-center gap-2 rounded-full bg-paper text-ink px-5 py-2.5 text-sm font-semibold hover:bg-paper/90 transition-colors"
          >
            Buy voucher
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
};

/* ───────────────────────────────────────────
   SECTION: PLATFORM METRICS
   ─────────────────────────────────────────── */

interface MetricsSectionProps {
  metrics?: IPlatformMetric;
  loading: boolean;
  error: Error | undefined;
}

const MetricsSection = ({ metrics, loading, error }: MetricsSectionProps) => (
  <section className="mb-14">
    <SectionHeader
      eyebrow="Community"
      title="Platform Metrics"
      meta={metrics?.weekIdentifier ? `WEEK ${metrics.weekIdentifier}` : undefined}
    />

    {loading ? (
      <PlatformMetricsSkeleton />
    ) : error ? (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load metrics"
        description="We had trouble fetching platform stats"
        ctaText="Retry"
        onCtaClick={() => window.location.reload()}
      />
    ) : metrics ? (
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Active Users */}
          <motion.div variants={fade} initial="hidden" animate="show" custom={0}>
            <Card className="p-5 h-full">
              <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-2">
                ACTIVE USERS
              </p>
              <p className="font-modern-display text-3xl text-ink">
                {metrics.activeUsersCount?.toLocaleString() ?? "—"}
              </p>
            </Card>
          </motion.div>

          {/* Total Revenue */}
          <motion.div variants={fade} initial="hidden" animate="show" custom={1}>
            <Card className="p-5 h-full">
              <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-2">
                TOTAL REVENUE
              </p>
              <p className="font-modern-display text-3xl text-ink">
                ₦{metrics.totalRevenue?.toLocaleString() ?? "0"}
              </p>
            </Card>
          </motion.div>

          {/* System Status */}
          <motion.div variants={fade} initial="hidden" animate="show" custom={2}>
            <Card className="p-5 h-full">
              <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-2">
                SYSTEM STATUS
              </p>
              <p className="font-modern-display text-3xl text-print-green capitalize">
                {metrics.systemHealthStatus ?? "Healthy"}
              </p>
            </Card>
          </motion.div>
        </div>

        {/* Top Providers & Trending Services */}
        {(metrics.topProviders?.length ?? 0) > 0 ||
        (metrics.mostOrderedServices?.length ?? 0) > 0 ? (
          <motion.div variants={fade} initial="hidden" animate="show" custom={3}>
            <Card className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {metrics.topProviders?.length ? (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-3">
                      Top Providers
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {metrics.topProviders.map((p) => (
                        <Pill key={p.id} tone="ink">
                          {p.providerName}
                        </Pill>
                      ))}
                    </div>
                  </div>
                ) : null}

                {metrics.mostOrderedServices?.length ? (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-3">
                      Trending Services
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {metrics.mostOrderedServices.map((s) => (
                        <Pill key={s} tone="orange">
                          {s}
                        </Pill>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </Card>
          </motion.div>
        ) : null}
      </div>
    ) : (
      <EmptyState
        icon={Sparkles}
        title="No metrics yet"
        description="Check back soon for platform highlights"
      />
    )}
  </section>
);

/* ───────────────────────────────────────────
   SECTION: TOP PROVIDERS
   ─────────────────────────────────────────── */

interface ProvidersSectionProps {
  providers: TopProvider[];
  loading: boolean;
  error: Error | undefined;
}

const ProvidersSection = ({ providers, loading, error }: ProvidersSectionProps) => (
  <section className="mb-14">
    <SectionHeader
      eyebrow="Providers"
      title="Hot this week"
      meta={!loading ? `${providers.length} vendors` : undefined}
    />

    {loading ? (
      <TopProvidersSkeleton />
    ) : error ? (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load providers"
        description="We had trouble fetching top providers"
        ctaText="Retry"
        onCtaClick={() => window.location.reload()}
      />
    ) : providers.length > 0 ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {providers.map((p, i) => (
          <TopProviderCard key={p.id} provider={p} index={i} />
        ))}
      </div>
    ) : (
      <EmptyState
        icon={Sparkles}
        title="No providers yet"
        description="Top providers will show up here once they're active"
        ctaText="Browse all services"
        ctaLink="/app/services"
      />
    )}
  </section>
);

/* ───────────────────────────────────────────
   SECTION: CATEGORIES
   ─────────────────────────────────────────── */

interface CategoriesSectionProps {
  categories: AppCategory[];
  loading: boolean;
  error: Error | undefined;
}

const CategoriesSection = ({ categories, loading, error }: CategoriesSectionProps) => {
  const [visibleCount, setVisibleCount] = useState(6);
  const visibleCategories = categories.slice(0, visibleCount);
  const hasMore = visibleCount < categories.length;

  return (
    <section className="mb-14">
      <SectionHeader eyebrow="Categories" title="Browse by type" />

      {loading ? (
        <CategoriesSkeleton />
      ) : error ? (
        <EmptyState
          icon={AlertCircle}
          title="Couldn't load categories"
          description="We had trouble fetching categories"
          ctaText="Retry"
          onCtaClick={() => window.location.reload()}
        />
      ) : categories.length > 0 ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {visibleCategories.map((c, i) => {
              const rawKey = c.iconName ?? c.name;
              const iconKey = rawKey.toLowerCase().replace(/[^a-z0-9]/g, "");
              const Icon = CATEGORY_ICONS[iconKey] ?? Sparkles;

              return (
                <motion.div key={c.name} variants={fade} initial="hidden" animate="show" custom={i}>
                  <Link
                    to={`/app/services?category=${encodeURIComponent(c.name)}`}
                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-print-red rounded-[18px]"
                  >
                    <Card className="p-0 aspect-square flex flex-col items-center justify-center gap-3 hover:shadow-soft transition-shadow">
                      <span className="h-12 w-12 rounded-2xl bg-gradient-to-br from-print-red/15 to-print-orange/15 flex items-center justify-center text-print-red">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-sm font-medium text-center px-2">{c.name}</span>
                    </Card>
                  </Link>
                </motion.div>
              );
            })}
          </div>
          {hasMore && (
            <button
              type="button"
              onClick={() => setVisibleCount((count) => Math.min(count + 6, categories.length))}
              className="mt-5 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper hover:bg-print-red transition-colors"
            >
              Load more categories
            </button>
          )}
        </>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="No categories yet"
          description="Categories will appear here once they're set up"
          ctaText="View all services"
          ctaLink="/app/services"
        />
      )}
    </section>
  );
};

/* ───────────────────────────────────────────
   PAGE
   ─────────────────────────────────────────── */

const AppHome = () => {
  const {
    data: providers = [],
    isLoading: loadingProviders,
    error: providersError,
  } = useSWR(KEYS.TOP_PROVIDERS, fetchTopProviders, {
    ...SWR_OPTS,
    onError: (e) =>
      toast.error({
        title: "Failed to load top providers",
        description: e.message ?? "Try refreshing",
      }),
  });

  const {
    data: categories = [],
    isLoading: loadingCategories,
    error: categoriesError,
  } = useSWR(KEYS.CATEGORIES, fetchCategories, {
    ...SWR_OPTS,
    onError: (e) =>
      toast.error({
        title: "Failed to load categories",
        description: e.message ?? "Try refreshing",
      }),
  });

  const {
    data: metrics,
    isLoading: loadingMetrics,
    error: metricsError,
  } = useSWR(KEYS.PLATFORM_METRICS, fetchPlatformMetrics, {
    ...SWR_OPTS,
    onError: (e) =>
      toast.error({
        title: "Failed to load platform metrics",
        description: e.message ?? "Try refreshing",
      }),
  });

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
      <HeroSection />
      <ProvidersSection providers={providers} loading={loadingProviders} error={providersError} />
      <CategoriesSection
        categories={categories}
        loading={loadingCategories}
        error={categoriesError}
      />
      <MetricsSection metrics={metrics} loading={loadingMetrics} error={metricsError} />
    </div>
  );
};

export default AppHome;
