import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Settings as SettingsIcon,
  Bell,
  Palette,
  LogOut,
  Crown,
  AlertTriangle,
  KeyRound,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { userApi, type Profile } from "@/lib/api/user.api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { handleLogout } from "@/lib/auth/logoutHandler";
import { mapPath, isEditorialPath, type UIVersion } from "@/lib/skin/paths";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

const PROFILE_KEY = ["profile"] as const;

/* -------------------------------------------------------------------------- */
/* MOCK — same pattern as dashboards. Replace with real fields when ready. */
/* -------------------------------------------------------------------------- */
const MOCK = {
  subscriptionPlan: "basic" as "basic" | "premium",
  subscriptionDaysLeft: 18,
  subscriptionTotalDays: 30,
};

function useProfileQuery() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: PROFILE_KEY,
    queryFn: async () => {
      const res = await userApi.getProfile();
      return res.data as Profile;
    },
    staleTime: 60_000,
  });
  const mutation = useMutation({
    mutationFn: async (patch: Partial<Profile>) => {
      const res = await userApi.updateProfile(patch);
      return res.data as Profile;
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: PROFILE_KEY });
      const previous = qc.getQueryData<Profile>(PROFILE_KEY);
      if (previous) qc.setQueryData<Profile>(PROFILE_KEY, { ...previous, ...patch });
      return { previous };
    },
    onError: (_e, _p, ctx) => {
      if (ctx?.previous) qc.setQueryData(PROFILE_KEY, ctx.previous);
      toast.error("Couldn't save changes");
    },
    onSuccess: (fresh) => qc.setQueryData(PROFILE_KEY, fresh),
  });
  return {
    profile: query.data,
    isLoading: query.isLoading,
    updateProfile: (patch: Partial<Profile>) => mutation.mutate(patch),
  };
}

const SettingsModal = ({ open, onOpenChange }: Props) => {
  const location = useLocation();
  const { profile } = useProfileQuery();
  const isEditorialRoute = isEditorialPath(location.pathname);
  const version: UIVersion = isEditorialRoute ? "editorial" : (profile?.uiVersion ?? "modern");
  return version === "modern" ? (
    <Settings open={open} onOpenChange={onOpenChange} />
  ) : (
    <EdSettings open={open} onOpenChange={onOpenChange} />
  );
};

/* ================================= modern ===================================== */

const Settings = ({ open, onOpenChange }: Props) => {
  const { profile, updateProfile } = useProfileQuery();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const version: UIVersion = profile?.uiVersion ?? "modern";

  const handleLogOut = () => {
    if (isLoggingOut) return;
    handleLogout(setIsLoggingOut, navigate, true);
  };

  const handleVersionSwitch = (newVersion: UIVersion) => {
    if (newVersion === version) return;
    updateProfile({ uiVersion: newVersion });
    onOpenChange(false);
    navigate(mapPath(location.pathname, newVersion));
    toast.success(`Switched to ${newVersion === "modern" ? "Modern" : "Editorial"} interface`);
  };

  const subPct = (MOCK.subscriptionDaysLeft / MOCK.subscriptionTotalDays) * 100;
  const isPremium = MOCK.subscriptionPlan === "premium";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-paper rounded-[32px] border border-ink/10 shadow-2xl w-[calc(100%-1.5rem)] sm:w-full max-w-md p-0 overflow-hidden max-h-[calc(100dvh-2rem)] flex flex-col">
        <div className="p-6 sm:p-8 border-b border-ink/5 bg-gradient-to-br from-paper to-paper-deep/30 shrink-0">
          <DialogHeader>
            <div className="flex items-center gap-4">
              <span className="h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-br from-print-orange to-print-red flex items-center justify-center text-paper shadow-[0_12px_24px_-8px_hsl(var(--print-red)/0.5)]">
                <SettingsIcon className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="font-modern-display text-2xl text-ink">
                  Settings
                </DialogTitle>
                <p className="text-sm text-ink/40 mt-0.5">Manage your preferences</p>
              </div>
            </div>
          </DialogHeader>
        </div>

        <div className="p-6 sm:p-8 space-y-8 overflow-y-auto flex-1 custom-scrollbar">
          {/* Subscription */}
          <Section icon={<Crown className="h-4 w-4" />} label="Subscription">
            <div
              className={cn(
                "p-5 rounded-2xl space-y-4 border transition-all duration-300",
                isPremium
                  ? "bg-gradient-to-br from-print-red/[0.03] to-print-orange/[0.03] border-print-red/20 shadow-sm"
                  : "bg-ink/[0.02] border-ink/5",
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-ink/30 mb-1">
                    Status
                  </div>
                  <div className="font-modern-display text-xl text-ink capitalize flex items-center gap-2">
                    {MOCK.subscriptionPlan}
                    {isPremium && <Sparkles className="h-4 w-4 text-print-red animate-pulse" />}
                  </div>
                </div>
                {!isPremium && (
                  <button className="text-xs font-bold bg-ink text-paper px-4 py-2 rounded-xl hover:bg-ink/80 transition-colors shadow-lg shadow-ink/10">
                    Upgrade
                  </button>
                )}
              </div>

              {isPremium && (
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-bold text-ink/40 uppercase tracking-tighter">
                    <span>{MOCK.subscriptionDaysLeft} days remaining</span>
                    <span>{subPct.toFixed(0)}%</span>
                  </div>
                  <div className="h-2 w-full bg-ink/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-print-orange to-print-red rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${subPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </Section>

          {/* Appearance */}
          <Section icon={<Palette className="h-4 w-4" />} label="Appearance">
            <div className="space-y-4">
              <ThemeToggle variant="modern" />
              <div className="grid grid-cols-2 gap-3">
                <SkinPreviewButton
                  skin="modern"
                  active={version === "modern"}
                  onClick={() => handleVersionSwitch("modern")}
                />
                <SkinPreviewButton
                  skin="editorial"
                  active={version === "editorial"}
                  onClick={() => handleVersionSwitch("editorial")}
                />
              </div>
            </div>
          </Section>

          {/* Notifications */}
          <Section icon={<Bell className="h-4 w-4" />} label="Notifications">
            <div className="bg-ink/[0.02] rounded-2xl border border-ink/5 overflow-hidden">
              <Row label="Master switch" border>
                <Toggle
                  on={!!profile?.notificationsEnabled}
                  disabled={!profile}
                  onChange={(v) => updateProfile({ notificationsEnabled: v } as Partial<Profile>)}
                />
              </Row>
              <Row label="Email receipts">
                <Toggle
                  on={!!profile?.emailReceipts}
                  disabled={!profile}
                  onChange={(v) => updateProfile({ emailReceipts: v } as Partial<Profile>)}
                />
              </Row>
            </div>
          </Section>

          {/* Security & Danger */}
          <div className="space-y-4 pt-2">
            <button className="w-full flex items-center justify-between bg-ink/[0.02] hover:bg-ink/[0.04] px-5 py-4 rounded-2xl text-sm font-medium text-ink/70 border border-ink/5 transition-all group">
              <span className="flex items-center gap-3">
                <KeyRound className="h-4 w-4 text-ink/40 group-hover:text-ink/60" /> Change password
              </span>
              <ChevronRight className="h-4 w-4 text-ink/20 group-hover:text-ink/40 transition-transform group-hover:translate-x-0.5" />
            </button>

            <div className="pt-4">
              {confirmDelete ? (
                <div className="bg-print-red/[0.03] border border-print-red/20 p-5 rounded-2xl space-y-4 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-2 text-print-red">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Dangerous Action
                    </span>
                  </div>
                  <p className="text-xs text-ink/60 leading-relaxed">
                    This permanently deletes your account, wallet balance, and game progress. This
                    cannot be undone.
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        toast.error("Account deletion requested");
                        setConfirmDelete(false);
                      }}
                      className="flex-1 text-xs font-bold bg-print-red text-paper py-3 rounded-xl hover:opacity-90 transition-opacity"
                    >
                      Delete forever
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 text-xs font-bold bg-ink/5 text-ink/60 py-3 rounded-xl hover:bg-ink/10 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleLogOut}
                    disabled={isLoggingOut}
                    className="w-full text-sm font-bold bg-ink/5 text-ink/60 py-4 rounded-2xl hover:bg-ink hover:text-paper transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" /> {isLoggingOut ? "Signing out..." : "Sign out"}
                  </button>
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="w-full text-xs font-bold text-print-red/40 hover:text-print-red transition-colors py-2"
                  >
                    Delete account
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ============================= EDITORIAL ================================== */

const EdSettings = ({ open, onOpenChange }: Props) => {
  const { profile, updateProfile } = useProfileQuery();
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const version: UIVersion = profile?.uiVersion ?? "editorial";

  const handleLogOut = () => {
    if (isLoggingOut) return;
    handleLogout(setIsLoggingOut, navigate, false);
  };

  const handleVersionSwitch = (newVersion: UIVersion) => {
    if (newVersion === version) return;
    updateProfile({ uiVersion: newVersion });
    onOpenChange(false);
    navigate(mapPath(location.pathname, newVersion));
    toast.success(`Switched to ${newVersion === "modern" ? "Modern" : "Editorial"} interface`);
  };

  const subPct = (MOCK.subscriptionDaysLeft / MOCK.subscriptionTotalDays) * 100;
  const isPremium = MOCK.subscriptionPlan === "premium";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-paper border-4 border-ink rounded-none w-[calc(100%-1.5rem)] sm:w-full max-w-2xl p-0 gap-0 max-h-[calc(100dvh-2rem)] overflow-hidden flex flex-col [&>button]:text-ink [&>button]:opacity-100 [&>button]:top-4 [&>button]:right-4 [&>button]:hover:bg-ink [&>button]:hover:text-paper [&>button]:border-2 [&>button]:border-ink [&>button]:p-1 [&>button]:transition-all">
        <div className="border-b-4 border-ink p-6 sm:p-8 bg-paper-deep/20 shrink-0">
          <DialogHeader className="space-y-0">
            <div className="flex items-baseline justify-between gap-4">
              <DialogTitle className="font-editorial text-4xl sm:text-6xl tracking-tight leading-none text-ink">
                SETTINGS
              </DialogTitle>
              <div className="text-right hidden sm:block">
                <span className="font-mono-display text-[10px] uppercase tracking-[0.4em] text-ink/40 block">
                  Vol. 01
                </span>
                <span className="font-mono-display text-[10px] uppercase tracking-[0.4em] text-ink/40 block">
                  No. 24
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between mt-6 pt-4 border-t-2 border-ink/10 font-mono-display text-[10px] uppercase tracking-[0.3em] text-ink/60">
              <span>Configuration Bureau</span>
              <span className="hidden sm:inline">User Preferences & Global Rules</span>
              <span>Est. {new Date().getFullYear()}</span>
            </div>
          </DialogHeader>
        </div>

        <div className="p-6 sm:p-8 space-y-12 overflow-y-auto flex-1 editorial-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
            <div className="md:col-span-7 space-y-12">
              {/* Subscription */}
              <EdSection label="I. Subscription Status">
                <div
                  className={cn(
                    "border-2 p-6 space-y-6 relative overflow-hidden",
                    isPremium ? "border-ink bg-paper-deep/10" : "border-ink/20",
                  )}
                >
                  <div className="flex items-start justify-between relative z-10">
                    <div>
                      <div className="font-mono-display text-[9px] uppercase tracking-[0.3em] text-ink/40 mb-2">
                        Current Tier
                      </div>
                      <div className="font-editorial italic text-3xl text-ink leading-none">
                        {MOCK.subscriptionPlan}
                      </div>
                    </div>
                    {!isPremium && (
                      <button className="border-2 border-ink bg-ink text-paper px-4 py-2 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:bg-paper hover:text-ink transition-colors">
                        Upgrade
                      </button>
                    )}
                  </div>

                  {isPremium && (
                    <div className="space-y-3 pt-4 border-t border-ink/10 relative z-10">
                      <div className="flex justify-between font-mono-display text-[9px] uppercase tracking-[0.3em] text-ink/60">
                        <span>{MOCK.subscriptionDaysLeft} Days Remaining</span>
                        <span>Cycle: {MOCK.subscriptionTotalDays}d</span>
                      </div>
                      <div className="h-3 w-full border border-ink bg-paper overflow-hidden p-0.5">
                        <div
                          className="h-full bg-ink transition-all duration-700"
                          style={{ width: `${subPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {isPremium && (
                    <div className="absolute -right-4 -bottom-4 opacity-[0.03] rotate-12">
                      <Crown className="h-24 w-24" />
                    </div>
                  )}
                </div>
              </EdSection>

              {/* Interface */}
              <EdSection label="II. Interface & Typography">
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-0 border-2 border-ink">
                    <SkinPreviewButton
                      skin="editorial"
                      active={version === "editorial"}
                      onClick={() => handleVersionSwitch("editorial")}
                      framed
                    />
                    <SkinPreviewButton
                      skin="modern"
                      active={version === "modern"}
                      onClick={() => handleVersionSwitch("modern")}
                      framed
                    />
                  </div>
                  <div className="pt-4 border-t border-ink/10">
                    <ThemeToggle variant="editorial" />
                  </div>
                </div>
              </EdSection>
            </div>

            <div className="md:col-span-5 space-y-12">
              {/* Notifications */}
              <EdSection label="III. Notifications">
                <div className="space-y-2">
                  <EdRow label="MASTER SWITCH">
                    <EdCheckbox
                      on={!!profile?.notificationsEnabled}
                      disabled={!profile}
                      onChange={(v) =>
                        updateProfile({ notificationsEnabled: v } as Partial<Profile>)
                      }
                    />
                  </EdRow>
                  <EdRow label="EMAIL RECEIPTS">
                    <EdCheckbox
                      on={!!profile?.emailReceipts}
                      disabled={!profile}
                      onChange={(v) => updateProfile({ emailReceipts: v } as Partial<Profile>)}
                    />
                  </EdRow>
                </div>
              </EdSection>

              {/* Security */}
              <EdSection label="IV. Security Protocols">
                <div className="space-y-4">
                  <button className="w-full flex items-center justify-between border-2 border-ink px-4 py-4 hover:bg-ink hover:text-paper transition-all group">
                    <span className="font-mono-display text-[10px] uppercase tracking-[0.25em] flex items-center gap-3">
                      <KeyRound className="h-4 w-4" /> Change password
                    </span>
                    <span className="font-mono-display text-xs group-hover:translate-x-1 transition-transform">
                      →
                    </span>
                  </button>
                  <button className="w-full flex items-center justify-between border-2 border-ink px-4 py-4 hover:bg-ink hover:text-paper transition-all group">
                    <span className="font-mono-display text-[10px] uppercase tracking-[0.25em] flex items-center gap-3">
                      <LogOut className="h-4 w-4" /> Global Sign out
                    </span>
                    <span className="font-mono-display text-xs group-hover:translate-x-1 transition-transform">
                      →
                    </span>
                  </button>
                </div>
              </EdSection>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-12 border-t-4 border-ink space-y-8">
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleLogOut}
                disabled={isLoggingOut}
                className="flex-1 bg-ink text-paper border-2 border-ink py-4 font-mono-display text-[11px] uppercase tracking-[0.3em] hover:bg-paper hover:text-ink transition-colors flex items-center justify-center gap-3 disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" /> {isLoggingOut ? "SIGNING OUT…" : "TERMINATE SESSION"}
              </button>

              {confirmDelete ? (
                <div className="flex-[1.5] border-2 border-print-red p-6 space-y-4 bg-print-red/5 animate-in fade-in">
                  <p className="font-mono-display text-[10px] uppercase tracking-[0.2em] text-print-red leading-relaxed font-bold">
                    WARNING: Permanent data destruction protocol will be initiated.
                  </p>
                  <div className="flex gap-4">
                    <button
                      onClick={() => {
                        toast.error("Account deletion requested");
                        setConfirmDelete(false);
                      }}
                      className="flex-1 border-2 border-print-red bg-print-red text-paper py-3 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:opacity-90 transition-opacity"
                    >
                      CONFIRM DELETION
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 border-2 border-ink py-3 font-mono-display text-[10px] uppercase tracking-[0.2em] hover:bg-ink hover:text-paper transition-colors"
                    >
                      ABORT
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="flex-1 border-2 border-print-red text-print-red py-4 font-mono-display text-[11px] uppercase tracking-[0.3em] hover:bg-print-red hover:text-paper transition-colors"
                >
                  DELETE ACCOUNT
                </button>
              )}
            </div>
            <div className="font-mono-display text-[8px] uppercase tracking-[0.5em] text-ink/30 text-center pb-4">
              End of Configuration File · Section S-01
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* --------------------------- Skin preview buttons ------------------------- */

const SkinPreviewButton = ({
  skin,
  active,
  onClick,
  framed = false,
}: {
  skin: "modern" | "editorial";
  active: boolean;
  onClick: () => void;
  framed?: boolean;
}) => {
  if (skin === "modern") {
    return (
      <button
        onClick={onClick}
        aria-pressed={active}
        className={cn(
          "relative flex flex-col items-start gap-2 p-4 rounded-2xl text-left transition-all group",
          "bg-gradient-to-br from-paper to-paper-deep/40",
          framed ? "" : "border border-ink/10",
          active
            ? "ring-2 ring-print-red shadow-[0_12px_24px_-12px_hsl(var(--print-red)/0.5)]"
            : "hover:border-ink/25",
        )}
      >
        <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-print-orange to-print-red shadow-sm group-hover:scale-110 transition-transform" />
        <span className="font-modern-display text-base font-bold text-ink leading-tight mt-1">
          Modern
        </span>
        <span className="text-[10px] text-ink/40 font-medium">Fluid & Vibrant</span>
        {active && (
          <span className="absolute top-3 right-3 h-2 w-2 rounded-full bg-print-red animate-pulse" />
        )}
      </button>
    );
  }
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "relative flex flex-col items-start gap-2 p-4 text-left transition-all group",
        framed ? "border-l-2 border-ink first:border-l-0" : "border-2 border-ink rounded-none",
        active ? "bg-ink text-paper" : "bg-paper text-ink hover:bg-ink/[0.04]",
      )}
    >
      <span
        className={cn(
          "font-mono-display text-[9px] uppercase tracking-[0.4em]",
          active ? "text-paper/50" : "text-ink/40",
        )}
      >
        Style E
      </span>
      <span className="font-editorial text-2xl leading-none tracking-tight mt-1">EDITORIAL</span>
      <span
        className={cn(
          "font-mono-display text-[9px] uppercase tracking-[0.3em] mt-1",
          active ? "text-paper/50" : "text-ink/40",
        )}
      >
        Serif · Print
      </span>
    </button>
  );
};

/* --------------------------------- atoms --------------------------------- */

const Section = ({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) => (
  <section className="space-y-4">
    <h3 className="text-[10px] uppercase tracking-[0.2em] text-ink/40 flex items-center gap-3 font-black">
      <span className="opacity-50">{icon}</span>
      {label}
    </h3>
    <div className="space-y-3">{children}</div>
  </section>
);

const Row = ({
  label,
  children,
  border,
}: {
  label: string;
  children: React.ReactNode;
  border?: boolean;
}) => (
  <div
    className={cn(
      "flex items-center justify-between px-5 py-4 transition-colors hover:bg-ink/[0.01]",
      border && "border-b border-ink/5",
    )}
  >
    <span className="text-sm font-medium text-ink/70">{label}</span>
    {children}
  </div>
);

const Toggle = ({
  on,
  onChange,
  disabled,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <button
    onClick={() => onChange(!on)}
    disabled={disabled}
    className={cn(
      "w-11 h-6 rounded-full relative transition-all duration-300 disabled:opacity-50 shrink-0",
      on
        ? "bg-gradient-to-br from-print-red to-print-orange shadow-[0_4px_12px_-4px_hsl(var(--print-red)/0.4)]"
        : "bg-ink/10",
    )}
    aria-pressed={on}
  >
    <span
      className={cn(
        "absolute top-1 h-4 w-4 rounded-full bg-paper shadow-sm transition-all duration-300 ease-out",
        on ? "left-6" : "left-1",
      )}
    />
  </button>
);

const EdSection = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <section className="space-y-4">
    <h3 className="font-mono-display text-[10px] uppercase tracking-[0.4em] text-ink font-bold border-b border-ink/10 pb-2">
      {label}
    </h3>
    <div className="space-y-4">{children}</div>
  </section>
);

const EdRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between border-b border-ink/10 py-3 group hover:bg-ink/[0.02] transition-colors px-1">
    <span className="font-mono-display text-[10px] uppercase tracking-[0.3em] text-ink/70 group-hover:text-ink transition-colors">
      {label}
    </span>
    {children}
  </div>
);

const EdCheckbox = ({
  on,
  onChange,
  disabled,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <button
    onClick={() => onChange(!on)}
    disabled={disabled}
    className={cn(
      "font-mono-display text-xs border-2 px-2 py-1 transition-all disabled:opacity-50",
      on
        ? "bg-ink text-paper border-ink"
        : "border-ink/20 hover:border-ink text-ink/40 hover:text-ink",
    )}
    aria-pressed={on}
  >
    {on ? "SELECTED" : "DESELECT"}
  </button>
);

export default SettingsModal;
