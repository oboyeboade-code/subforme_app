import useSWR from "swr";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, RefreshCw, AlertCircle, Clock, ExternalLink, X, Check } from "lucide-react";
import { Card, Pill, Button, SectionHeader } from "@/components/modern/UI";
import { cn } from "@/lib/utils";
import { serviceApi, type CustomerSubscription } from "@/lib/api/";
import { useNavigate } from "react-router-dom";

// Unified with Dashboard / Readmore so checkout revalidation refreshes this page.
const SUBS_KEY = "subscriptions";

const subsFetcher = async (): Promise<CustomerSubscription[]> =>
  serviceApi.getSubscriptions().then((res) => res.data.subscriptions);

const checkIsExpiringSoon = (sub: CustomerSubscription) => {
  if (sub.status !== "active" || !sub.expiresAt) return false;
  const sevenDaysInMs = 7 * 24 * 60 * 60 * 1000;
  const timeRemaining = new Date(sub.expiresAt).getTime() - Date.now();
  return timeRemaining > 0 && timeRemaining < sevenDaysInMs;
};

const SubCard = ({ sub }: { sub: CustomerSubscription }) => {
  const [revealed, setRevealed] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();
  const isExpiringSoon = checkIsExpiringSoon(sub);

  const handleConfirm = () => {
    navigate(`/app/readmore/${sub.serviceId}`);
  };

  return (
    <motion.div
      className="relative group"
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <Card className="p-0 overflow-hidden relative min-h-[220px]">
        {/* Inline Confirmation Overlay - Replaces the problematic external modal */}
        <AnimatePresence>
          {showConfirm && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 z-20 bg-paper/95 backdrop-blur-sm p-6 flex flex-col items-center justify-center text-center space-y-4"
            >
              <div className="w-12 h-12 rounded-full bg-print-red/10 flex items-center justify-center">
                <ExternalLink className="h-6 w-6 text-print-red" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-ink">View Details?</h4>
                <p className="text-xs text-ink/60 px-4">
                  You are about to view the booking details for {sub.serviceName}.
                </p>
              </div>
              <div className="flex gap-2 w-full pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => setShowConfirm(false)}
                >
                  <X className="h-4 w-4 mr-1" /> Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="flex-1 bg-print-red hover:bg-print-red/90 border-none text-white"
                  onClick={handleConfirm}
                >
                  <Check className="h-4 w-4 mr-1" /> Continue
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className={cn(
            "px-5 py-4 flex items-center justify-between border-b border-ink/5 transition-colors duration-300",
            sub.status === "active" && "bg-gradient-to-r from-print-green/10 to-print-green/5",
            isExpiringSoon && "from-print-red/10 to-print-red/5",
            (sub.status === "used" || sub.status === "expired") && "bg-ink/[0.03]",
          )}
        >
          <div className="flex flex-col">
            <h3 className="font-modern-display">
              <button onClick={() => setShowConfirm(true)} className="text-left group/title">
                <span className="text-base font-bold text-ink group-hover/title:text-print-red transition-colors block">
                  {sub.serviceName}
                </span>
              </button>
            </h3>
            {isExpiringSoon && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-print-red uppercase tracking-tighter">
                <Clock className="h-3 w-3" /> Expires Soon
              </span>
            )}
          </div>
          <Pill tone={isExpiringSoon ? "red" : sub.status === "active" ? "green" : "ink"}>
            {sub.status}
          </Pill>
        </div>

        <div className="p-5 space-y-3">
          <CodeRow label="Auth" code={sub.auth_code} revealed={revealed} />
          <CodeRow label="Serv" code={sub.serv_code} revealed={revealed} />
          <Button
            variant={revealed ? "outline" : "soft"}
            fullWidth
            onClick={() => setRevealed((r) => !r)}
            className="h-10 transition-all active:scale-95"
          >
            {revealed ? (
              <>
                <EyeOff className="h-4 w-4 mr-2" /> Hide Codes
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 mr-2" /> Reveal Codes
              </>
            )}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
};

const CodeRow = ({
  label,
  code,
  revealed,
}: {
  label: string;
  code?: string;
  revealed: boolean;
}) => (
  <div className="flex items-stretch gap-2">
    <span className="w-14 flex items-center justify-center bg-ink/[0.06] text-ink/70 text-[11px] font-medium uppercase tracking-wider rounded-lg shrink-0">
      {label}
    </span>
    <span
      className={cn(
        "flex-1 rounded-lg bg-ink/[0.03] border border-ink/12 px-3 py-2 font-mono text-sm tracking-wider text-ink transition-all duration-300 overflow-hidden text-ellipsis whitespace-nowrap",
        !revealed && "select-none text-ink/10 blur-[3px]",
      )}
    >
      {revealed ? code : "••••-••••••"}
    </span>
  </div>
);

const SubCardSkeleton = () => (
  <Card className="p-0 overflow-hidden animate-pulse">
    <div className="px-5 py-4 flex items-center justify-between border-b border-ink/5 bg-ink/[0.03]">
      <div className="h-6 w-28 bg-ink/10 rounded-md" />
      <div className="h-6 w-16 bg-ink/10 rounded-full" />
    </div>
    <div className="p-5 space-y-3">
      <div className="flex items-stretch gap-2">
        <div className="w-14 h-9 bg-ink/10 rounded-lg" />
        <div className="flex-1 h-9 bg-ink/10 rounded-lg" />
      </div>
      <div className="flex items-stretch gap-2">
        <div className="w-14 h-9 bg-ink/10 rounded-lg" />
        <div className="flex-1 h-9 bg-ink/10 rounded-lg" />
      </div>
      <div className="h-10 w-full bg-ink/10 rounded-lg" />
    </div>
  </Card>
);

const Subs = () => {
  const {
    data: subs,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR(SUBS_KEY, subsFetcher, {
    revalidateOnFocus: false,
  });

  const active = subs?.filter((s) => s.status === "active") ?? [];
  const history = subs?.filter((s) => s.status === "used" || s.status === "expired") ?? [];
  const expiringSoon = active.filter(checkIsExpiringSoon);
  const regularActive = active.filter((s) => !checkIsExpiringSoon(s));

  const handleRefresh = () => mutate();

  if (error && !isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
        <Card className="p-5 bg-print-red text-paper flex items-center justify-between">
          <p className="text-sm font-medium">Failed to load subscriptions</p>
          <Button
            variant="outline"
            onClick={handleRefresh}
            className="bg-paper text-ink hover:bg-paper/90"
          >
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-10 md:py-14">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <SectionHeader eyebrow="Your codes" title="Subscriptions" />
          <Button
            variant="ghost"
            onClick={handleRefresh}
            disabled={isValidating}
            className="text-xs shrink-0"
          >
            <RefreshCw className={cn("h-4 w-4", isValidating && "animate-spin")} />
            {isValidating ? "Refreshing..." : "Refresh"}
          </Button>
        </div>

        <div className="mb-8 flex flex-wrap gap-3">
          {expiringSoon.length > 0 && <Pill tone="red">{expiringSoon.length} Expiring Soon</Pill>}
          <Pill tone="green">{active.length} Active</Pill>
          <Pill tone="ink">{history.length} History</Pill>
        </div>

        <Card className="mb-10 p-4 border-l-4 border-print-red bg-print-red/5 flex gap-4 items-start">
          <AlertCircle className="h-5 w-5 text-print-red shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-ink">Subscription Policy</h4>
            <p className="text-sm text-ink/70 leading-relaxed">
              Each code is valid for 1 year from the date of purchase. Codes not redeemed within
              that period will expire permanently.
            </p>
          </div>
        </Card>

        {expiringSoon.length > 0 && (
          <Section eyebrow="Action required" title="Expires Soon">
            {expiringSoon.map((s) => (
              <SubCard key={s._id} sub={s} />
            ))}
          </Section>
        )}

        <Section eyebrow="Ready to redeem" title="Active Subscriptions">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <SubCardSkeleton key={i} />)
          ) : regularActive.length > 0 ? (
            regularActive.map((s) => <SubCard key={s._id} sub={s} />)
          ) : expiringSoon.length === 0 ? (
            <EmptyState text="You don't have any active subscriptions." />
          ) : (
            <div className="col-span-full text-xs uppercase tracking-widest text-ink/40 py-8 text-center">
              All active subscriptions are expiring soon.
            </div>
          )}
        </Section>

        <Section eyebrow="Past codes" title="History">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => <SubCardSkeleton key={i} />)
          ) : history.length > 0 ? (
            history.map((s) => <SubCard key={s._id} sub={s} />)
          ) : (
            <EmptyState text="No subscription history yet." />
          )}
        </Section>
      </div>
    </motion.div>
  );
};

const Section = ({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="mb-12">
    <SectionHeader eyebrow={eyebrow} title={title} />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">{children}</div>
  </section>
);

const EmptyState = ({ text }: { text: string }) => (
  <div className="col-span-full text-xs uppercase tracking-widest text-ink/40 py-8 text-center">
    {text}
  </div>
);

export default Subs;
