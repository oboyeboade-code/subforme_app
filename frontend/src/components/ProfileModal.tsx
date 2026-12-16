import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { isEditorialPath } from "@/lib/skin/paths";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { userApi, type Profile } from "@/lib/api/user.api";
import { toast } from "sonner";
import {
  User as UserIcon,
  Mail,
  Phone,
  Globe2,
  BadgeCheck,
  Sparkles,
  Calendar,
} from "lucide-react";

const MOCK = {
  coins: 2840,
  totalSpend: 18750,
  activeSubs: 4,
  streakDays: 12,
  emailVerified: true,
  memberSince: "2024-03-14",
  timezone: "Africa/Lagos",
  phone: "+234 801 234 5678",
};

const TIMEZONES = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Africa/Johannesburg",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Dubai",
  "Asia/Singapore",
];

const calcLevel = (spend: number, subs: number, streak: number) => {
  const xp = Math.floor(spend / 1000) + subs * 25 + streak * 10;
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 10)));
  const nextLevelXp = Math.pow(level + 1, 2) * 10;
  const prevLevelXp = Math.pow(level, 2) * 10;
  const progress = Math.min(100, ((xp - prevLevelXp) / (nextLevelXp - prevLevelXp)) * 100);
  const titles = ["Newcomer", "Explorer", "Regular", "Enthusiast", "Veteran", "Champion", "Legend"];
  const title = titles[Math.min(level - 1, titles.length - 1)] ?? "Legend";
  return { xp, level, progress, title };
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export const ProfileModal = ({ open, onOpenChange }: Props) => {
  const location = useLocation();
  const [version, setVersion] = useState<Profile["uiVersion"]>("modern");
  const [hydrated, setHydrated] = useState(false);
  const isEditorialRoute = isEditorialPath(location.pathname);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      try {
        const res = await userApi.getProfile();
        if (alive) setVersion(res.data.uiVersion ?? (isEditorialRoute ? "editorial" : "modern"));
      } catch (error: unknown) {
        console.warn("Profile UI version detection failed; using the route default.", error);
      } finally {
        if (alive) setHydrated(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, isEditorialRoute]);

  if (!hydrated && open) return null;

  const activeSkin = isEditorialRoute ? "editorial" : version;

  return activeSkin === "modern" ? (
    <ModernProfile open={open} onOpenChange={onOpenChange} />
  ) : (
    <EditorialProfile open={open} onOpenChange={onOpenChange} />
  );
};

function useProfileForm(open: boolean) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState(MOCK.phone);
  const [timezone, setTimezone] = useState(MOCK.timezone);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        setLoading(true);
        const response = await userApi.getProfile();
        const p: Profile = response.data;
        setName(p.name ?? "");
        setEmail(p.email ?? "");
        setPhone(p.phone ?? MOCK.phone);
        setTimezone(p.timezone ?? MOCK.timezone);
      } catch {
        toast.error("Failed to load profile");
      } finally {
        setLoading(false);
      }
    })();
  }, [open]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    try {
      setSaving(true);
      await userApi.updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        timezone,
      });
      toast.success("Profile updated");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const level = calcLevel(MOCK.totalSpend, MOCK.activeSubs, MOCK.streakDays);
  const memberSince = new Date(MOCK.memberSince).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  });

  return {
    name,
    setName,
    email,
    setEmail,
    phone,
    setPhone,
    timezone,
    setTimezone,
    loading,
    saving,
    save,
    level,
    memberSince,
  };
}

/* ============================== MODERN VARIANT ================================ */

export const ModernProfile = ({ open, onOpenChange }: Props) => {
  const f = useProfileForm(open);
  const initials = (f.name || "U")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="modern-card rounded- w-[calc(100%-1.5rem)] sm:w-full max-w-lg p-0 overflow-hidden max-h-[calc(100dvh-2rem)] flex flex-col gap-0 border-0">
        <div className="p-5 sm:p-6 border-b border-border bg-gradient-to-br from-card to-paper-deep/30 shrink-0">
          <DialogHeader>
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center font-modern-display font-semibold text-white bg-gradient-to-br from-print-red to-print-orange shadow-[0_10px_24px_-10px_hsl(var(--print-red)/0.55)]">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <DialogTitle className="font-modern-display text-xl sm:text-2xl tracking-tight truncate">
                  Edit Profile
                </DialogTitle>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="modern-pill">
                    <Sparkles className="h-3 w-3 text-print-red" />
                    Lv. {f.level.level} · {f.level.title}
                  </span>
                  <span className="text-xs text-muted-foreground font-modern">{f.memberSince}</span>
                </div>
              </div>
            </div>
            <div className="mt-4 h-1.5 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-print-orange to-print-red transition-all"
                style={{ width: `${f.level.progress}%` }}
              />
            </div>
          </DialogHeader>
        </div>

        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto flex-1 modern-bg">
          {f.loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground font-modern">
              Loading…
            </div>
          ) : (
            <form onSubmit={f.save} className="space-y-6" id="modern-profile-form">
              <ModernSection icon={<UserIcon className="h-3.5 w-3.5" />} label="Identity">
                <ModernField label="Full name">
                  <input
                    value={f.name}
                    onChange={(e) => f.setName(e.target.value)}
                    className={modernInput}
                    placeholder="Full name"
                  />
                </ModernField>
                <ModernField label="Email" icon={<Mail className="h-3.5 w-3.5" />}>
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={f.email}
                      onChange={(e) => f.setEmail(e.target.value)}
                      className={modernInput}
                    />
                    {MOCK.emailVerified && (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-print-green/10 text-print-green text- font-medium border border-print-green/20">
                        <BadgeCheck className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                </ModernField>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ModernField label="Phone" icon={<Phone className="h-3.5 w-3.5" />}>
                    <input
                      value={f.phone}
                      onChange={(e) => f.setPhone(e.target.value)}
                      className={modernInput}
                    />
                  </ModernField>
                  <ModernField label="Timezone" icon={<Globe2 className="h-3 w-3" />}>
                    <select
                      value={f.timezone}
                      onChange={(e) => f.setTimezone(e.target.value)}
                      className={modernInput}
                    >
                      {TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                  </ModernField>
                </div>
              </ModernSection>

              <ModernSection icon={<Calendar className="h-3.5 w-3.5" />} label="Account">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-card p-3">
                    <div className="text- uppercase tracking-wider text-muted-foreground font-medium">
                      Member since
                    </div>
                    <div className="font-modern font-semibold mt-1">{f.memberSince}</div>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-3">
                    <div className="text- uppercase tracking-wider text-muted-foreground font-medium">
                      Coins
                    </div>
                    <div className="font-modern font-semibold mt-1">
                      {MOCK.coins.toLocaleString()}
                    </div>
                  </div>
                </div>
              </ModernSection>
            </form>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-border bg-card/60 backdrop-blur-md shrink-0 flex gap-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={f.saving}
            className="modern-btn-ghost flex-1 justify-center text-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="modern-profile-form"
            disabled={f.saving}
            className="modern-btn-primary flex-1 justify-center text-sm disabled:opacity-50"
          >
            {f.saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const modernInput =
  "w-full bg-background border border-border focus:border-ring focus:ring-2 focus:ring-ring/20 px-3.5 py-2.5 rounded-xl text-sm font-modern text-foreground outline-none transition-all placeholder:text-muted-foreground";

const ModernSection = ({
  icon,
  label,
  children,
}: {
  icon?: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) => (
  <section className="space-y-3">
    <h3 className="text- uppercase tracking-widest text-muted-foreground flex items-center gap-2 font-semibold font-modern">
      {icon} {label}
    </h3>
    <div className="space-y-3">{children}</div>
  </section>
);

const ModernField = ({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <label className="block space-y-1.5">
    <span className="text- font-medium text-muted-foreground flex items-center gap-1.5 font-modern">
      {icon} {label}
    </span>
    {children}
  </label>
);

/* ========================== EDITORIAL VARIANT ============================= */

export const EditorialProfile = ({ open, onOpenChange }: Props) => {
  const f = useProfileForm(open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-paper border-2 border-ink rounded-none w-[calc(100%-1.5rem)] sm:w-full max-w-xl p-0 gap-0 max-h-[calc(100dvh-2rem)] overflow-hidden flex flex-col [&>button]:text-ink [&>button]:opacity-100 [&>button]:top-3 sm:[&>button]:top-5 [&>button]:right-3 sm:[&>button]:right-5 [&>button]:hover:bg-ink [&>button]:hover:text-paper [&>button]:border-2 [&>button]:border-ink [&>button]:p-1">
        <div className="border-b-2 border-ink p-4 sm:p-5 bg-paper-deep/40 shrink-0">
          <DialogHeader className="space-y-0">
            <div className="flex items-baseline justify-between gap-3 min-w-0">
              <DialogTitle className="font-editorial text-2xl sm:text-4xl tracking-[-0.02em] leading-none text-ink truncate">
                PROFILE
              </DialogTitle>
              <span className="font-mono-display text- uppercase tracking-[0.3em] text-ink/60 shrink-0">
                Sec. P
              </span>
            </div>
          </DialogHeader>
        </div>

        <div className="p-4 sm:p-5 space-y-6 overflow-y-auto flex-1">
          {f.loading ? (
            <div className="py-8 text-center font-mono-display text-sm text-muted-foreground">
              Loading profile…
            </div>
          ) : (
            <form onSubmit={f.save} className="space-y-6" id="ed-profile-form">
              <EdSection label="§ Identity">
                <EdField label="Full name">
                  <input
                    value={f.name}
                    onChange={(e) => f.setName(e.target.value)}
                    className={edInput}
                  />
                </EdField>
                <EdField label="Email">
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      value={f.email}
                      onChange={(e) => f.setEmail(e.target.value)}
                      className={edInput}
                    />
                    {MOCK.emailVerified && (
                      <span className="shrink-0 border-2 border-ink px-2 py-1 font-mono-display text- uppercase tracking-[0.25em] bg-ink text-paper">
                        Verified
                      </span>
                    )}
                  </div>
                </EdField>
                <EdField label="Phone">
                  <input
                    value={f.phone}
                    onChange={(e) => f.setPhone(e.target.value)}
                    className={edInput}
                  />
                </EdField>
                <EdField label="Timezone">
                  <select
                    value={f.timezone}
                    onChange={(e) => f.setTimezone(e.target.value)}
                    className={edInput}
                  >
                    {TIMEZONES.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </EdField>
              </EdSection>
            </form>
          )}
        </div>

        <div className="border-t-2 border-ink p-4 shrink-0 flex gap-2 bg-paper-deep/30">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={f.saving}
            className="flex-1 border-2 border-ink py-2 font-mono-display text-xs uppercase tracking-wider hover:bg-paper-deep disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="ed-profile-form"
            disabled={f.saving}
            className="flex-1 border-2 border-ink bg-print-red text-primary-foreground py-2 font-mono-display text-xs uppercase tracking-wider hover:opacity-90 disabled:opacity-50"
          >
            {f.saving ? "Saving…" : "Save"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const edInput =
  "w-full border-2 border-ink bg-paper-deep px-3 py-2 font-mono-display text-sm outline-none focus:bg-paper";
const EdSection = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <section className="space-y-3">
    <h3 className="font-mono-display text- uppercase tracking-[0.3em] text-ink">{label}</h3>
    <div className="border-t-2 border-ink pt-3 space-y-3">{children}</div>
  </section>
);
const EdField = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="font-mono-display text- uppercase tracking-[0.2em] text-muted-foreground mb-1 block">
      {label}
    </span>
    {children}
  </label>
);
