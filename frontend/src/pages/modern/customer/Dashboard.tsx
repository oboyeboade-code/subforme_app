import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { motion, type Variants } from "framer-motion";
import {
  AlertCircle,
  Settings,
  Pencil,
  ArrowRight,
  Zap,
  Sparkles,
  CalendarClock,
  ShieldCheck,
  Ticket,
  Compass,
  Coins,
  Store,
} from "lucide-react";
import useSWR from "swr";

import SettingsModal from "@/components/SettingsModal";
import { ModernProfile } from "@/components/ProfileModal";

import { Card, Pill, SectionHeader } from "@/components/modern/UI";

import { userApi, serviceApi, type CustomerSubscription, type Profile } from "@/lib/api/";

import { toast } from "@/hooks/use-toast";

/* ───────────────────────────────────────────
   KEYS & FETCHERS
   ─────────────────────────────────────────── */

const KEYS = {
  PROFILE: "profile",
  // Unified with Subs so checkout revalidation refreshes both pages.
  MINE: "sub/me",
} as const;

const SWR_OPTS = { revalidateOnFocus: false } as const;

const fetchProfile = () => userApi.getProfile().then((res) => res.data);
const fetchSubs = () => serviceApi.getSubscriptions().then((res) => res.data.subscriptions || []);

/* ───────────────────────────────────────────
   HELPERS
   ─────────────────────────────────────────── */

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

const fade: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.05 },
  }),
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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const {
    data: profileData,
    error: profileError,
    isLoading: profileLoading,
  } = useSWR<Profile>(KEYS.PROFILE, fetchProfile, {
    ...SWR_OPTS,
    onError: (err) =>
      toast.error({ title: "Profile error", description: err.message || "Try refreshing" }),
  });

  const {
    data: subscriptionsData = [],
    error: subsError,
    isLoading: subsLoading,
  } = useSWR<CustomerSubscription[]>(KEYS.MINE, fetchSubs, {
    ...SWR_OPTS,
    onError: (err) =>
      toast.error({ title: "Subscription error", description: err.message || "Try refreshing" }),
  });

  const hasError = profileError || subsError;

  const profile = {
    name: profileData?.name,
    email: profileData?.email,
    joined: profileData?.createdAt ? new Date(profileData.createdAt).toLocaleDateString() : "",
  };

  const type = profileData?.subscriptionPlan;
  const subs = useMemo(() => subscriptionsData || [], [subscriptionsData]);

  const active = useMemo(
    () => subs.filter((s: CustomerSubscription) => s?.status === "active"),
    [subs],
  );
  const history = useMemo(
    () => subs.filter((s: CustomerSubscription) => s?.status !== "active"),
    [subs],
  );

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

  if (hasError) {
    return (
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
        <EmptyState
          icon={AlertCircle}
          title="Could not load dashboard"
          description="Something went wrong fetching your data"
          ctaText="Refresh Page"
          ctaLink=""
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
      {/* HERO — matches AppHome welcome banner */}
      {profileLoading ? (
        <HeroSkeleton />
      ) : (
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
              <button
                onClick={() => setProfileOpen(true)}
                className="flex items-center gap-5 text-left group min-w-0"
              >
                <span className="h-16 w-16 rounded-2xl bg-paper/15 backdrop-blur border border-paper/25 flex items-center justify-center font-modern-display text-2xl text-paper shrink-0">
                  {initialsOf(profile.name)}
                </span>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/15 backdrop-blur border border-paper/25 px-3 py-1 text-[11px] font-medium">
                    <Zap className="h-3 w-3" />
                    Your dashboard
                  </span>
                  <h1 className="font-modern-display mt-3 text-3xl md:text-4xl tracking-tight leading-[1.1] flex items-center gap-2 truncate">
                    {profile.name}
                    <Pencil className="h-4 w-4 opacity-0 group-hover:opacity-80 transition-opacity shrink-0" />
                  </h1>
                  <p className="mt-1.5 text-paper/80 text-sm truncate">
                    Joined {profile.joined} · {profile.email}
                  </p>
                </div>
              </button>

              <button
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-paper text-ink px-5 py-2.5 text-sm font-semibold hover:bg-paper/90 transition-colors shrink-0"
              >
                <Settings className="h-4 w-4" />
                Settings
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* QUICK ACTIONS */}
      <section className="mb-14">
        <SectionHeader eyebrow="Shortcuts" title="Quick actions" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {QUICK_ACTIONS.map((action, i) => (
            <QuickActionCard key={action.to} {...action} i={i} />
          ))}
        </div>
      </section>

      {/* RECENT SUBS */}
      <section className="mb-14">
        <SectionHeader
          eyebrow="Subscriptions"
          title="Active subs"
          meta={active.length > 0 ? `${active.length} active` : undefined}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {subsLoading ? (
            <SubCardSkeleton count={3} />
          ) : active.length > 0 ? (
            active.slice(0, 3).map((sub: CustomerSubscription, i: number) => {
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
                  i={i}
                />
              );
            })
          ) : (
            <EmptyState
              icon={Sparkles}
              title="No active subscriptions"
              description="Subscribe to a service to see it here"
              ctaText="Browse services"
              ctaLink="/app/services"
            />
          )}
        </div>

        {active.length > 3 && (
          <div className="mt-6 flex justify-center">
            <Link
              to="/app/subs"
              className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-2.5 text-sm font-medium text-ink/70 hover:bg-ink/[0.06] hover:border-ink/30 transition-colors"
            >
              View all subscriptions <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {/* PLAN CARD */}
      {!profileLoading && type && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
        >
          <Card className="p-5 mb-14 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-print-red/15 to-print-orange/15 flex items-center justify-center text-print-red">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50 mb-1">
                  Current Plan
                </p>
                <p className="font-modern-display text-2xl capitalize">
                  {type}{" "}
                  <span className="text-ink/40 text-base">
                    · {activeSubsCount} active sub{activeSubsCount === 1 ? "" : "s"}
                  </span>
                </p>
              </div>
            </div>
            {type !== "premium" && (
              <Link
                to="/app/plans"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-print-red to-print-orange text-paper px-5 py-2.5 text-sm font-semibold hover:brightness-105 transition-all"
              >
                Upgrade to Premium <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </Card>
        </motion.div>
      )}

      {/* STATS (Re-imagined) */}
      <section className="mb-14">
        <SectionHeader eyebrow="Your Journey" title="Activity Overview" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          <StatCard icon={Sparkles} label="Active Subs" value={activeSubsCount} i={0} />
          <StatCard icon={Ticket} label="Total Subs" value={subs.length} i={1} />
          <StatCard icon={CalendarClock} label="Expiring Soon" value={expiringSoon} i={2} />
          <StatCard icon={ShieldCheck} label="History" value={history.length} i={3} />
        </div>
      </section>

      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      <ModernProfile open={profileOpen} onOpenChange={setProfileOpen} />
    </div>
  );
};

/* ─────────────── SUB-COMPONENTS ─────────────── */

const StatCard = ({
  icon: Icon,
  label,
  value,
  i = 0,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  i?: number;
}) => (
  <motion.div variants={fade} initial="hidden" animate="show" custom={i}>
    <Card className="p-5 h-full">
      <div className="flex items-center gap-2 mb-2 text-ink/50">
        <Icon className="h-3.5 w-3.5" />
        <p className="text-[11px] uppercase tracking-[0.2em]">{label}</p>
      </div>
      <p className="font-modern-display text-3xl text-ink">{value}</p>
    </Card>
  </motion.div>
);

const QuickActionCard = ({
  icon: Icon,
  label,
  description,
  to,
  i = 0,
}: {
  icon: React.ElementType;
  label: string;
  description: string;
  to: string;
  i?: number;
}) => (
  <motion.div variants={fade} initial="hidden" animate="show" custom={i}>
    <Link to={to} className="block h-full group">
      <Card className="p-5 h-full flex items-start gap-4 hover:border-print-red/30 hover:shadow-[0_12px_28px_-16px_hsl(var(--ink)/0.25)] transition-all">
        <span className="h-11 w-11 rounded-2xl bg-gradient-to-br from-print-red/15 to-print-orange/15 flex items-center justify-center text-print-red shrink-0">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="font-medium text-ink flex items-center gap-1">
            {label}
            <ArrowRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-70 group-hover:translate-x-0 transition-all" />
          </p>
          <p className="text-sm text-ink/55 mt-0.5">{description}</p>
        </div>
      </Card>
    </Link>
  </motion.div>
);

const SubCard = ({
  title,
  status,
  tone,
  pct,
  daysLeft,
  i = 0,
}: {
  title: string;
  status: string;
  tone: "green" | "orange";
  pct?: number;
  daysLeft?: number | null;
  i?: number;
}) => (
  <motion.div variants={fade} initial="hidden" animate="show" custom={i}>
    <Card className="p-5 flex flex-col justify-between min-h-[140px] h-full hover:border-print-red/20 transition-colors">
      <p className="font-medium text-ink leading-tight">{title}</p>
      {typeof pct === "number" && (
        <div className="mt-3">
          <div className="h-1 rounded-full bg-ink/8 overflow-hidden">
            <div
              className={cn(
                "h-full transition-all",
                tone === "green" ? "bg-print-green" : "bg-print-orange",
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          {daysLeft !== null && daysLeft !== undefined && (
            <p className="text-[10px] text-ink/45 mt-1">{daysLeft}d left</p>
          )}
        </div>
      )}
      <div className="flex items-center justify-between mt-3">
        <Pill tone={tone} className="text-[10px] uppercase tracking-wider">
          {status}
        </Pill>
        <div
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            tone === "green" ? "bg-print-green" : "bg-print-orange",
          )}
        />
      </div>
    </Card>
  </motion.div>
);

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  ctaText: string;
  ctaLink: string;
}

const EmptyState = ({ icon: Icon, title, description, ctaText, ctaLink }: EmptyStateProps) => (
  <div className="w-full sm:col-span-2 lg:col-span-3 text-center py-12 rounded-[18px] border border-ink/12 bg-ink/[0.02]">
    <Icon className="h-12 w-12 text-ink/20 mx-auto mb-4" />
    <h3 className="font-modern-display text-lg text-ink mb-2">{title}</h3>
    <p className="text-ink/55 text-sm mb-6">{description}</p>
    <Link
      to={ctaLink}
      className="inline-flex items-center gap-2 bg-gradient-to-br from-print-red to-print-orange text-paper px-6 py-2.5 rounded-full font-medium text-sm hover:brightness-105 transition-all"
    >
      {ctaText}
      <ArrowRight className="h-4 w-4" />
    </Link>
  </div>
);

const HeroSkeleton = () => (
  <div className="relative overflow-hidden rounded-[24px] p-7 md:p-10 mb-12 bg-ink/5 animate-pulse min-h-[180px]" />
);

const SubCardSkeleton = ({ count = 3 }: { count?: number }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <div
        key={i}
        className="p-5 flex flex-col justify-between min-h-[140px] rounded-[18px] border border-ink/12 bg-paper animate-pulse"
      >
        <div className="h-4 w-3/4 bg-ink/5 rounded" />
        <div className="h-1 w-full bg-ink/5 rounded mt-3" />
        <div className="flex items-center justify-between mt-3">
          <div className="h-5 w-16 bg-ink/5 rounded-full" />
          <div className="h-1.5 w-1.5 rounded-full bg-ink/5" />
        </div>
      </div>
    ))}
  </>
);

export default Dashboard;
