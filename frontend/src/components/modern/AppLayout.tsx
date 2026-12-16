import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, Navigate, useNavigate } from "react-router-dom";
import AppLogo from "./SubformeLogo";
import { motion, AnimatePresence } from "framer-motion";
import { Coins, LogOut, Sparkles, Menu, X, Pin, Loader2, ShoppingBag } from "lucide-react";
import { SpiderModal, SettingsModal, FullPageLoader } from "@/components";
import {
  coinApi,
  cartApi,
  wishlistApi,
  type CoinBalanceData,
  type ICartItem,
  type IWishlistItem,
} from "@/lib/api/";
import { cn } from "@/lib/utils";
import { handleLogout } from "@/lib/auth/logoutHandler";
import { useRoleRedirect } from "@/hooks/use-role-redirect";
import useSWR from "swr";

const TABS = [
  { to: "/app", label: "Home", end: true },
  { to: "/app/services", label: "Services" },
  { to: "/app/dashboard", label: "Dashboard" },
  { to: "/app/subs", label: "Subs" },
  { to: "/app/bookings", label: "Bookings" },
];

const AppLayout = () => {
  const [spiderOpen, setSpiderOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { data: cartData, isLoading: cartLoading } = useSWR<ICartItem[]>(
    "customer/cart",
    () => cartApi.getCart().then((res) => res.data.cart || []),
    { revalidateOnFocus: false },
  );

  const { data: wishlistData, isLoading: wishlistLoading } = useSWR<IWishlistItem[]>(
    "customer/wishlist",
    () => wishlistApi.getWishlist().then((res) => res.data.wishlist || []),
    { revalidateOnFocus: false },
  );

  const { data: coin, isLoading: coinLoading } = useSWR<CoinBalanceData>(
    "coins/balance",
    () => coinApi.getBalance().then((res) => res.data),
    { revalidateOnFocus: false },
  );

  const cart = cartData ?? [];
  const wishlist = wishlistData ?? [];
  const cartTotalQty = cart.reduce((acc, item) => acc + (item.qty || 1), 0);
  const pinnedCount = wishlist.length;

  const location = useLocation();
  const navigate = useNavigate();

  const { isLoading, isError, role } = useRoleRedirect("/app", true);

  const onLogoutClick = () => {
    if (isLoggingOut) return;
    handleLogout(setIsLoggingOut, navigate);
  };

  const showLoader = isLoading;
  const showLogin = !isLoading && (isError || !role);
  const showApp = !isLoading && !isError && role;

  return (
    <>
      {showLoader && <FullPageLoader text="Authenticating..." />}

      {showLogin && <Navigate to="/login" replace />}

      {showApp && (
        <div className="min-h-screen modern-bg text-ink flex flex-col font-modern">
          <header className="sticky top-0 z-40 backdrop-blur-md bg-paper/75 border-b border-ink/5">
            <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-4">
              <Link to="/app" className="flex items-center gap-2">
                <AppLogo />
              </Link>

              <span className="text-xs font-medium text-ink/50 hidden sm:block">Modern</span>

              <nav className="hidden md:block">
                <ul className="flex items-center gap-1 bg-ink/[0.04] rounded-full p-1">
                  {TABS.map((t) => (
                    <li key={t.to}>
                      <NavLink
                        to={t.to}
                        end={t.end}
                        className={({ isActive }) =>
                          cn(
                            "relative px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
                            isActive ? "text-paper" : "text-ink/70 hover:text-ink",
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <motion.span
                                layoutId="modern-nav-pill"
                                className="absolute inset-0 rounded-full bg-ink -z-0"
                                transition={{ type: "spring", stiffness: 400, damping: 32 }}
                              />
                            )}
                            <span className="relative z-10">{t.label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="hidden md:flex items-center gap-2">
                <button
                  onClick={() => setSpiderOpen(true)}
                  className="h-9 w-9 rounded-full border border-ink/12 bg-paper/70 text-print-orange flex items-center justify-center hover:bg-paper transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                </button>

                <Link
                  to="/app/pinned"
                  aria-label={`Wishlist with ${pinnedCount} items`}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-ink/12 bg-paper/70 text-sm font-medium hover:bg-paper transition-colors relative"
                >
                  <Pin className="h-3.5 w-3.5 text-print-orange" />
                  {wishlistLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-ink/40" />
                  ) : pinnedCount > 0 ? (
                    <motion.span
                      key={pinnedCount}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-print-red text-white text-xs font-bold absolute -top-2 -right-2"
                    >
                      {pinnedCount}
                    </motion.span>
                  ) : null}
                </Link>
                <Link
                  to="/app/lineup"
                  aria-label={`Cart with ${cartTotalQty} items`}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-ink/12 bg-paper/70 text-sm font-medium hover:bg-paper transition-colors relative"
                >
                  <ShoppingBag className="h-3.5 w-3.5 mx-auto text-print-orange" />
                  {cartLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-ink/40" />
                  ) : cartTotalQty > 0 ? (
                    <motion.span
                      key={cartTotalQty}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-print-red text-white text-xs font-bold absolute -top-2 -right-2"
                    >
                      {cartTotalQty}
                    </motion.span>
                  ) : null}
                </Link>

                <motion.div
                  key={coin?.balance}
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 0.3 }}
                >
                  <Link
                    to="/app/voucher"
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-ink/12 bg-paper/70 text-sm font-medium hover:bg-paper transition-colors"
                  >
                    <Coins className="h-3.5 w-3.5 text-print-orange" />
                    {coinLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-ink/40" />
                    ) : (
                      (coin?.balance ?? 0).toLocaleString()
                    )}
                  </Link>
                </motion.div>

                <button
                  onClick={onLogoutClick}
                  disabled={isLoggingOut}
                  className="h-9 w-9 rounded-full bg-gradient-to-br from-print-red to-print-orange text-paper flex items-center justify-center shadow-[0_8px_18px_-10px_hsl(var(--print-red)/0.6)] hover:brightness-105 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isLoggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                </button>
              </div>

              <button
                onClick={() => setMobileOpen((v) => !v)}
                className="md:hidden h-9 w-9 rounded-full border border-ink/12 bg-paper flex items-center justify-center"
              >
                {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>

            <AnimatePresence>
              {mobileOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="md:hidden border-t border-ink/5 bg-paper overflow-hidden"
                >
                  <div className="px-5 py-4 flex flex-col gap-2">
                    {TABS.map((t) => (
                      <NavLink
                        key={t.to}
                        to={t.to}
                        end={t.end}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            "block px-4 py-3 rounded-xl text-sm font-medium",
                            isActive ? "bg-ink text-paper" : "bg-ink/[0.04] text-ink",
                          )
                        }
                      >
                        {t.label}
                      </NavLink>
                    ))}
                    <div className="grid grid-cols-3 gap-2 pt-2">
                      <button
                        onClick={() => {
                          setSpiderOpen(true);
                          setMobileOpen(false);
                        }}
                        className="px-2 py-3 rounded-xl border border-ink/12 text-xs font-medium"
                      >
                        Play
                      </button>
                      <Link
                        to="/app/pinned"
                        onClick={() => setMobileOpen(false)}
                        aria-label={`Wishlist with ${pinnedCount} items`}
                        className="px-2 py-3 rounded-xl border border-ink/12 text-xs font-medium text-center relative"
                      >
                        <Pin className="h-4 w-4 mx-auto mb-1" />
                        {pinnedCount > 0 && (
                          <span className="absolute top-0 right-0 inline-flex items-center justify-center h-4 w-4 rounded-full bg-print-red text-white text-xs font-bold">
                            {pinnedCount}
                          </span>
                        )}
                      </Link>
                      <Link
                        to="/app/lineup"
                        onClick={() => setMobileOpen(false)}
                        aria-label={`Cart with ${cartTotalQty} items`}
                        className="px-2 py-3 rounded-xl border border-ink/12 text-xs font-medium text-center relative"
                      >
                        <ShoppingBag className="h-4 w-4 mx-auto mb-1" />
                        {cartTotalQty > 0 && (
                          <span className="absolute top-0 right-0 inline-flex items-center justify-center h-4 w-4 rounded-full bg-print-red text-white text-xs font-bold">
                            {cartTotalQty}
                          </span>
                        )}
                      </Link>
                      <button
                        onClick={onLogoutClick}
                        disabled={isLoggingOut}
                        className="px-2 py-3 rounded-xl bg-gradient-to-br from-print-red to-print-orange text-paper text-xs font-medium disabled:opacity-70 flex items-center justify-center gap-1"
                      >
                        {isLoggingOut ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Out</span>
                          </>
                        ) : (
                          "Out"
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </header>

          <main className="flex-1 relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={
                  { duration: 0.3, ease: [0.22, 1, 0.36, 1] } as Parameters<
                    typeof motion.div
                  >[0]["transition"]
                }
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="border-t border-ink/5 mt-12">
            <div className="max-w-7xl mx-auto px-5 md:px-8 py-6 flex items-center justify-between flex-wrap gap-3 text-sm text-ink/55">
              <span>
                &copy; <AppLogo inline className="text-sm" /> &trade; {new Date().getFullYear()}
              </span>
              <div className="flex items-center gap-4">
                <Link to="/app/voucher" className="hover:text-ink transition-colors">
                  Rewards
                </Link>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="hover:text-ink transition-colors"
                >
                  Help &amp; settings
                </button>
              </div>
            </div>
          </footer>

          <SpiderModal open={spiderOpen} onOpenChange={setSpiderOpen} />
          <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
        </div>
      )}
    </>
  );
};

export default AppLayout;
