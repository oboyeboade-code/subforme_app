import { useState } from "react";
import { Link, useNavigate, Outlet, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  LogOut,
  RefreshCw,
  Settings as SettingsIcon,
  Loader2,
  Menu,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/ThemeToggle";
import AppLogo from "./SubformeLogo";
import { handleLogout } from "@/lib/auth/logoutHandler";
import { useRoleRedirect } from "@/hooks/use-role-redirect";
import { FullPageLoader } from "@/components";
import SettingsModal from "@/components/SettingsModal";
import { mapPath } from "@/lib/skin/paths";
import { cn } from "@/lib/utils";

const VendorLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { isAuthorized, isLoading } = useRoleRedirect({
    allowedRoles: ["vendor"],
    redirectPath: "/editorial/vendor-login",
  });

  const handleManualRefresh = async () => {
    try {
      setRefreshing(true);
      await queryClient.invalidateQueries();
      toast.success("Dashboard refreshed");
    } catch {
      toast.error("Failed to refresh");
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = () => {
    handleLogout(setIsLoggingOut, navigate, false);
  };

  const handleSwitchToModern = () => {
    const modernPath = mapPath(location.pathname, "modern");
    navigate(modernPath);
    toast.success("Switched to Modern interface");
  };

  if (isLoading) return <FullPageLoader />;
  if (!isAuthorized) return null;

  const navLinks = [
    { label: "DASHBOARD", href: "/editorial/vendor" },
    { label: "LISTING REQUEST", href: "/editorial/vendor/request-listing" },
    { label: "EARNINGS", href: "/editorial/vendor/earnings" },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col font-editorial">
      {/* Top utility banner */}
      <div className="border-b-2 border-ink px-4 py-2 flex items-center justify-between font-mono-display text-[10px] uppercase tracking-[0.25em] bg-paper-deep">
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 bg-print-green animate-pulse" />
          <span>VENDOR DESK · EDITORIAL</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handleSwitchToModern}
            className="hover:underline flex items-center gap-1 text-[10px] tracking-[0.2em]"
            title="Switch to Modern interface"
          >
            <span>SWITCH TO MODERN</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Main header */}
      <header className="border-b-4 border-double border-ink px-4 sm:px-8 py-5 bg-paper">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="space-y-1">
            <Link to="/editorial/vendor" className="inline-block">
              <AppLogo className="h-7 sm:h-8" />
            </Link>
            <p className="font-mono-display text-[11px] sm:text-xs uppercase tracking-[0.3em] text-ink/60">
              Merchant Operations & Control
            </p>
          </div>

          {/* Desktop Nav and Actions */}
          <div className="hidden md:flex items-center gap-3">
            <nav className="flex items-center gap-1 border-2 border-ink p-1">
              {navLinks.map((link) => {
                const active = location.pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    className={cn(
                      "px-3 py-1.5 font-mono-display text-xs uppercase tracking-[0.2em] transition-colors",
                      active ? "bg-ink text-paper" : "hover:bg-paper-deep",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="border-2 border-ink p-2 hover:bg-paper-deep transition-colors disabled:opacity-50"
              title="Refresh data"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
            </button>

            <ThemeToggle variant="editorial" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="border-2 border-ink p-2 hover:bg-paper-deep transition-colors"
                  title="Settings & Account"
                >
                  <SettingsIcon className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-none border-2 border-ink bg-paper text-ink p-0 shadow-[4px_4px_0_0_hsl(var(--ink))]"
              >
                <DropdownMenuLabel className="font-mono-display text-xs uppercase tracking-[0.2em] p-3 border-b-2 border-ink">
                  Vendor Session
                </DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => setSettingsOpen(true)}
                  className="font-mono-display text-xs uppercase tracking-[0.15em] p-3 rounded-none cursor-pointer focus:bg-paper-deep"
                >
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleSwitchToModern}
                  className="font-mono-display text-xs uppercase tracking-[0.15em] p-3 rounded-none cursor-pointer focus:bg-paper-deep"
                >
                  Switch to Modern
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-ink/20 m-0" />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  disabled={isLoggingOut}
                  className="font-mono-display text-xs uppercase tracking-[0.15em] p-3 rounded-none cursor-pointer text-print-red focus:bg-print-red/10"
                >
                  {isLoggingOut ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Signing out...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <LogOut className="h-3.5 w-3.5" /> Sign out
                    </span>
                  )}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile Actions and Hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle variant="editorial" />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="border-2 border-ink p-2 hover:bg-paper-deep transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown / Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pt-4 border-t-2 border-ink space-y-3">
            <nav className="flex flex-col gap-1 border-2 border-ink p-2 bg-paper-deep">
              {navLinks.map((link) => {
                const active = location.pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "px-3 py-2 font-mono-display text-xs uppercase tracking-[0.2em] transition-colors",
                      active ? "bg-ink text-paper" : "hover:bg-paper",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="grid grid-cols-2 gap-2 font-mono-display text-xs uppercase tracking-[0.15em]">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSettingsOpen(true);
                }}
                className="border-2 border-ink p-2.5 flex items-center justify-center gap-2 hover:bg-paper-deep transition-colors"
              >
                <SettingsIcon className="h-4 w-4" /> Settings
              </button>
              <button
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="border-2 border-ink p-2.5 flex items-center justify-center gap-2 hover:bg-paper-deep transition-colors disabled:opacity-50"
              >
                <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} /> Refresh
              </button>
            </div>

            <div className="pt-2 border-t border-ink/20 flex flex-col gap-2 font-mono-display text-xs uppercase tracking-[0.15em]">
              <button
                onClick={handleSwitchToModern}
                className="w-full border-2 border-ink py-2.5 text-center hover:bg-paper-deep transition-colors"
              >
                Switch to Modern
              </button>
              <button
                onClick={handleSignOut}
                disabled={isLoggingOut}
                className="w-full border-2 border-print-red text-print-red py-2.5 text-center hover:bg-print-red/10 transition-colors flex items-center justify-center gap-2"
              >
                {isLoggingOut ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Signing out...
                  </>
                ) : (
                  <>
                    <LogOut className="h-3.5 w-3.5" /> Sign out
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main content body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8">
        <Outlet />
      </main>

      <footer className="border-t-2 border-ink bg-paper-deep">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 font-mono-display text-xs uppercase tracking-wider text-ink/60 flex items-center justify-between flex-wrap gap-3">
          <span>&copy; {new Date().getFullYear()} · Vendor Desk · Editorial Ledger Vol. I</span>
          <button
            type="button"
            onClick={handleSwitchToModern}
            className="uppercase tracking-wider hover:text-ink transition-colors"
          >
            Switch to modern
          </button>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
};

export default VendorLayout;
