import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useEditorial } from "@/hooks/use-editorial";
import useSWR from "swr";
import {
  Settings,
  Pencil,
  ArrowRight,
  AlertCircle,
  Sparkles,
  Zap,
  CalendarClock,
  ShieldCheck,
  Ticket,
  Compass,
  Coins,
  Store,
} from "lucide-react";
import SettingsModal from "@/components/SettingsModal";
import { EditorialProfile } from "@/components/ProfileModal";
import {
  userApi,
  serviceApi,
  type Profile,
  type CustomerSubscription,
} from "@/lib/api/";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/* ───────────────────────────────────────────
   KEYS & FETCHERS
   ─────────────────────────────────────────── */

const KEYS = {
  PROFILE: "profile",
  SERVICES: "customer/services",
  MINE: "subs/me",
} as const;

const fetchers = {
  [KEYS.PROFILE]: () => userApi.getProfile().then((res) => res.data),
  [KEYS.SERVICES]: () => serviceApi.listServices().then((res) => res.data.services),
  [KEYS.MINE]: () =>
    serviceApi.getSubscriptions().then((res) => res.data.subscriptions || []),
};

const SWR_OPTS = { revalidateOnFocus: false } as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRING_WINDOW_MS = 3 * DAY_MS;
const SUB_LIFETIME_MS = 30 * DAY_MS;

const initialsOf = (name?: string) => {
  if (!name) return "??";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

/* ───────────────────────────────────────────
   QUICK ACTIONS
   ─────────────────────────────────────────── */

const QUICK_ACTIONS = [
  {
    icon: Compass,
    label: "Browse services",
    description: "Discover vendors & offers",
    to: "/app/services",
  },
  {
    icon: Ticket,
    label: "My subscriptions",
    description: "View codes & status",
    to: "/app/subs",
  },
  {
    icon: Store,
    label: "Your bag",
    description: "Items ready to redeem",
    to: "/app/lineup",
  },
  {
    icon: Coins,
    label: "Buy voucher",
    description: "Top up & redeem",
    to: "/app/voucher",
  },
] as const;

/* ───────────────────────────────────────────
   PAGE
   ─────────────────────────────────────────── */

const Dashboard = () => {
  const { pathFor } = useEditorial();
  const {
    data: profileData,
    error: profileError,
    isLoading: profileLoading,
  } = useSWR<Profile>(KEYS.PROFILE, fetchers[KEYS.PROFILE], {
    ...SWR_OPTS,
    onError: (err) =>
      toast.error({ title: "Profile error", description: err.message || "Try refreshing" }),
  });

  const {
    data: subscriptionsData = [],
    error: subsError,
    isLoading: subsLoading,
  } = useSWR<CustomerSubscription[]>(KEYS.MINE, fetchers[KEYS.MINE], {
    ...SWR_OPTS,
    onError: (err) =>
      toast.error({ title: "Subscription error", description: err.message || "Try refreshing" }),
  });

  const hasError = profileError || subsError;

  const profile = useMemo(
    () => ({
      name: profileData?.name,
      email: profileData?.email,
      joined: profileData?.createdAt
        ? new Date(profileData.createdAt).toLocaleDateString()
        : "",
    }),
    [profileData],
  );

  const type = profileData?.subscriptionPlan;
  const subs = useMemo(() => subscriptionsData || [], [subscriptionsData]);

  const active = useMemo(() => subs.filter((s: CustomerSubscription) => s?.status === "active"), [subs]);
  const history = useMemo(() => subs.filter((s: CustomerSubscription) => s?.status !== "active"), [subs]);

  const expiringSoon = useMemo(
    () =>
      active.filter((s: CustomerSubscription) => {
        if (!s?.expiresAt) return false;
        const msLeft = new Date(s.expiresAt).getTime() - Date.now();
        return msLeft > 0 && msLeft < EXPIRING_WINDOW_MS;
      }).length,
    [active],
  );

  const activeSubsCount = active.length;

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  if (hasError) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-10">
        <EmptyState
          icon={AlertCircle}
          title="Could not load dashboard"
          description="Something went wrong fetching your data"
          ctaText="Refresh Page"
          ctaLink="/editorial"
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* HERO BANNER */}
      {profileLoading ? (
        <HeroSkeleton />
      ) : (
        <div className="relative border-2 border-ink p-8 md:p-10 mb-12 bg-card overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <button
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-5 text-left group min-w-0"
            >
              <div className="h-16 w-16 border-2 border-ink bg-print-orange flex items-center justify-center font-editorial italic text-2xl text-ink group-hover:bg-print-red group-hover:text-white transition-colors shrink-0">
                {initialsOf(profile.name)}
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 border border-ink/20 bg-ink/5 px-3 py-1 font-mono-display text-[10px] uppercase tracking-wider text-ink/70">
                  <Zap className="h-3 w-3" />
                  Your dashboard
                </span>
                <h1 className="font-editorial mt-3 text-3xl md:text-4xl text-ink leading-[1.1] flex items-center gap-2 truncate">
                  {profile.name}
                  <Pencil className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </h1>
                <p className="mt-2 text-ink/60 font-mono-display text-[10px] uppercase tracking-wider truncate">
                  Joined {profile.joined} · {profile.email}
                </p>
              </div>
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-2 border-2 border-ink bg-paper px-4 py-3 font-mono-display text-[10px] uppercase tracking-wider text-ink hover:bg-ink hover:text-paper transition-colors shrink-0"
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>
          </div>

          <div
            className="absolute inset-0 opacity-[0.03] pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(circle at 2px 2px, black 1px, transparent 0)",
              backgroundSize: "24px 24px",
            }}
          />
        </div>
      )}

      {/* QUICK ACTIONS */}
      <section className="mb-12">
        <SectionHeader eyebrow="Shortcuts" title="Quick actions" pageNum="Pg. 01" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_ACTIONS.map((action) => (
            <QuickActionCard key={action.to} {...action} to={pathFor(action.to)} />
          ))}
        </div>
      </section>

      {/* ACTIVE SUBS */}
      <section className="mb-12">
        <SectionHeader
          eyebrow="Subscriptions"
          title="Active subs"
          pageNum="Pg. 02"
          meta={
            active.length > 3 ? (
              <Link
                to="/editorial/app/subs"
                className="group inline-flex items-center gap-1.5 font-mono-display text-[10px] uppercase tracking-[0.2em] text-ink hover:text-print-red transition-colors"
              >
                View all
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : undefined
          }
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subsLoading ? (
            <SubCardSkeleton count={3} />
          ) : active.length > 0 ? (
            active.slice(0, 3).map((sub: CustomerSubscription) => {
              const serviceName = sub.serviceName ?? "Unknown Service";
              const expiresAt = sub.expiresAt ? new Date(sub.expiresAt).getTime() : null;
              const msLeft = expiresAt ? expiresAt - Date.now() : null;
              const isExpiring = msLeft !== null && msLeft < EXPIRING_WINDOW_MS;
              const pct =
                msLeft !== null
                  ? Math.max(0, Math.min(100, Math.round((msLeft / SUB_LIFETIME_MS) * 100)))
                  : 100;
              const tone = isExpiring ? "orange" : "green";
              const statusLabel = isExpiring ? "Expires soon" : "Active";
              return (
                <SubCard
                  key={sub._id}
                  title={serviceName}
                  status={statusLabel}
                  tone={tone}
                  pct={pct}
                  daysLeft={msLeft !== null ? Math.max(0, Math.floor(msLeft / DAY_MS)) : null}
                />
              );
            })
          ) : (
            <div className="sm:col-span-2 lg:col-span-3">
              <EmptyState
                icon={Sparkles}
                title="No active subscriptions"
                description="Subscribe to a service to see it here"
                ctaText="Browse services"
                ctaLink="/editorial/app/services"
              />
            </div>
          )}
        </div>
      </section>

      {/* PLAN STRIP */}
      {!profileLoading && type && (
        <div
          className={cn(
            "border-2 border-ink text-white px-5 py-4 mb-12 flex items-center justify-between flex-wrap gap-4",
            type === "basic" && "bg-zinc-800",
            type === "premium" && "bg-print-orange",
          )}
        >
          <div className="flex items-center gap-3">
            <span className="font-mono-display text-xs uppercase tracking-[0.2em]">Plan</span>
            <span className="font-editorial italic text-2xl capitalize">{type}</span>
            <span className="font-mono-display text-[10px] uppercase tracking-wider opacity-80">
              · {activeSubsCount} active sub{activeSubsCount === 1 ? "" : "s"}
            </span>
          </div>
          {type !== "premium" && (
            <Link
              to="/editorial/app/plans"
              className="inline-flex items-center gap-2 bg-white text-ink border-2 border-white px-4 py-2 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:bg-paper transition-colors"
            >
              Upgrade <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}

      {/* STAT STRIP / ACTIVITY OVERVIEW */}
      <section className="mb-4 pb-8 border-b-2 border-ink">
        <SectionHeader eyebrow="Your Journey" title="Activity Overview" pageNum="Pg. 03" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <EdStat label="Active Subs" value={activeSubsCount} icon={Sparkles} />
          <EdStat label="Total Subs" value={subs.length} icon={Ticket} />
          <EdStat label="Expiring Soon" value={expiringSoon} icon={CalendarClock} />
          <EdStat label="History" value={history.length} icon={ShieldCheck} />
        </div>
      </section>

      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      <EditorialProfile open={profileOpen} onOpenChange={setProfileOpen} />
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

const QuickActionCard = ({
  icon: Icon,
  label,
  description,
  to,
}: {
  icon: React.ElementType;
  label: string;
  description: string;
  to: string;
}) => (
  <Link
    to={to}
    className="block h-full group border-2 border-ink bg-card p-4 transition-colors"
  >
    <div className="flex items-start gap-3">
      <span className="h-10 w-10 border-2 border-ink bg-print-orange/20 flex items-center justify-center text-print-red shrink-0 group-hover:bg-print-red group-hover:text-white transition-colors">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="font-editorial text-lg text-ink flex items-center gap-1 leading-tight">
          {label}
          <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
        </p>
        <p className="font-mono-display text-[10px] uppercase tracking-wider text-muted-foreground mt-1">
          {description}
        </p>
      </div>
    </div>
  </Link>
);

const EdStat = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ElementType;
}) => (
  <div className="border-2 border-ink bg-card px-4 py-3">
    <div className="flex items-center gap-2 mb-1 text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      <p className="font-mono-display text-[10px] uppercase tracking-[0.2em]">{label}</p>
    </div>
    <p className="font-editorial text-2xl text-ink">{value}</p>
  </div>
);

const SubCard = ({
  title,
  status,
  tone,
  pct,
  daysLeft,
}: {
  title: string;
  status: string;
  tone: "green" | "orange";
  pct?: number;
  daysLeft?: number | null;
}) => (
  <div className="border-2 border-ink bg-card p-4 min-h-[130px] flex flex-col justify-between">
    <p className="font-editorial text-lg text-ink leading-tight">{title}</p>
    {typeof pct === "number" && (
      <div className="mt-2">
        <div className="h-1.5 border border-ink/40 bg-paper overflow-hidden">
          <div
            className={cn(
              "h-full transition-all",
              tone === "green" ? "bg-green-600" : "bg-print-orange",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        {daysLeft !== null && daysLeft !== undefined && (
          <p className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1">
            {daysLeft}d left
          </p>
        )}
      </div>
    )}
    <div className="flex items-center justify-between mt-3">
      <span
        className={cn(
          "font-mono-display text-[10px] uppercase tracking-[0.2em] px-2 py-0.5 border-2",
          tone === "green"
            ? "border-green-600 text-green-700 bg-green-50"
            : "border-print-orange text-print-orange bg-paper",
        )}
      >
        {status}
      </span>
      <div
        className={cn(
          "h-2 w-2",
          tone === "green" ? "bg-green-600" : "bg-print-orange",
        )}
      />
    </div>
  </div>
);

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  ctaText: string;
  ctaLink: string;
}

const EmptyState = ({ icon: Icon, title, description, ctaText, ctaLink }: EmptyStateProps) => (
  <div className="w-full text-center py-12 border-2 border-dashed border-ink/20 bg-paper-deep/30">
    <Icon className="h-12 w-12 text-ink/30 mx-auto mb-4" />
    <h3 className="font-editorial text-lg text-ink mb-2">{title}</h3>
    <p className="text-ink/60 font-mono-display text-xs uppercase tracking-wider mb-6">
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

const Skeleton = ({ className = "" }: { className?: string }) => (
  <div className={`animate-pulse bg-ink/10 ${className}`} />
);

const HeroSkeleton = () => (
  <div className="relative border-2 border-ink/20 p-8 md:p-10 mb-12 bg-card flex items-center gap-5">
    <Skeleton className="h-16 w-16" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-3 w-64" />
    </div>
    <Skeleton className="h-10 w-24" />
  </div>
);

const SubCardSkeleton = ({ count = 3 }: { count?: number }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <div
        key={i}
        className="border-2 border-ink/20 bg-card p-4 min-h-[120px] flex flex-col justify-between"
      >
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-1 w-full" />
        <div className="flex items-center justify-between mt-2">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-4 w-4" />
        </div>
      </div>
    ))}
  </>
);

export default Dashboard;
