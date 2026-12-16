import { useState, useEffect } from "react";
import { Link, useNavigate, Outlet, Navigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  LogOut,
  RefreshCw,
  Settings as SettingsIcon,
  Loader2,
  Check,
  Sparkles,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import AppLogo from "./SubformeLogo";
import { handleLogout } from "@/lib/auth/logoutHandler";
import FullPageLoader from "@/components/FullPageLoader";
import { useRoleRedirect } from "@/hooks/use-role-redirect";
import { cn } from "@/lib/utils";
import { mapPath, type UIVersion } from "@/lib/skin/paths";

const SKIN_KEY = "vendor_skin";

const VendorLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { isLoading, isError, role } = useRoleRedirect("/vendor", true);

  if (isLoading) {
    return <FullPageLoader text="Authenticating..." />;
  }

  if (isError || !role) {
    return <Navigate to="/vendor-login" replace />;
  }

  const refreshBookings = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["vendor", "me"] });
    setTimeout(() => {
      setRefreshing(false);
      toast.success("Bookings refreshed");
    }, 400);
  };

  const handleLogOut = () => {
    if (isLoggingOut) return;
    handleLogout(setIsLoggingOut, navigate);
  };

  const handleSkinSwitch = (newSkin: UIVersion) => {
    if (newSkin === "modern") return; // already here
    localStorage.setItem(SKIN_KEY, newSkin);
    const newPath = mapPath(location.pathname, newSkin);
    navigate(newPath);
    toast.success("Switched to Editorial interface");
  };

  return (
    <div className="min-h-screen modern-bg text-ink font-modern-body">
      <header className="sticky top-0 z-40 backdrop-blur-md bg-paper/75 border-b border-ink/5">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <Link to="" className="flex items-center gap-2">
            <AppLogo />
            <span className="text-sm text-ink/55 hidden sm:inline">/ vendor</span>
          </Link>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label="Dashboard settings"
                  className="inline-flex items-center justify-center p-2.5 rounded-full bg-gradient-to-br from-print-red to-print-orange text-paper shadow-[0_10px_24px_-10px_hsl(var(--print-red)/0.55)] hover:brightness-105 active:scale-95 transition-all"
                >
                  <SettingsIcon className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 rounded-xl border-ink/10 shadow-2xl">
                <DropdownMenuLabel className="text-[11px] text-ink/50 font-semibold">
                  Quick settings
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {/* Skin Switcher */}
                <div className="px-2 py-3">
                  <p className="text-[11px] text-ink/50 font-semibold mb-2.5 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-print-orange" />
                    Interface Style
                  </p>
                  <div className="space-y-2">
                    <button
                      onClick={() => handleSkinSwitch("editorial")}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs bg-ink/[0.04] hover:bg-ink/[0.08] text-ink/80 transition-all group"
                    >
                      <span className="font-medium">Editorial</span>
                      <span className="text-[10px] text-ink/40 group-hover:text-ink/60">
                        Serif · ruled
                      </span>
                    </button>
                    <button
                      onClick={() => {}}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs bg-gradient-to-br from-print-orange/10 to-print-red/10 border border-print-red/20 text-ink font-semibold"
                    >
                      <span>Modern</span>
                      <Check className="h-3.5 w-3.5 text-print-red" />
                    </button>
                  </div>
                </div>

                <DropdownMenuSeparator />
                <div className="px-2 py-2">
                  <p className="text-[11px] text-ink/50 font-semibold mb-2">Theme</p>
                  <ThemeToggle variant="modern" />
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={refreshBookings} disabled={refreshing}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
                  {refreshing ? "Refreshing…" : "Refresh bookings"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/vendor")}>
                  <ArrowRight className="h-4 w-4 mr-2" /> Go to home
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={handleLogOut}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 text-xs text-ink/65 hover:text-print-red px-2 transition-colors"
            >
              {isLoggingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}{" "}
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="border-t border-ink/5 mt-12">
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-6 flex flex-wrap items-center justify-between gap-3 text-xs text-ink/55">
          <span>
            &copy; <AppLogo inline className="text-sm" /> &trade; {new Date().getFullYear()}
          </span>
          <div className="flex items-center gap-4">
            <Link to="/vendor/request-listing" className="hover:text-print-red transition-colors">
              Request listing
            </Link>
            <a
              href="mailto:providers@subforme.app"
              className="hover:text-print-red transition-colors"
            >
              Support
            </a>
            <button
              type="button"
              onClick={handleLogOut}
              disabled={isLoggingOut}
              className="hover:text-print-red transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default VendorLayout;
