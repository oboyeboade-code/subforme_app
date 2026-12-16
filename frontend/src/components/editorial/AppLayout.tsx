import { useState } from "react";
import { Link, Outlet, Navigate, useNavigate } from "react-router-dom";
import useSWR from "swr";

import { useRoleRedirect } from "@/hooks/use-role-redirect";
import { handleLogout } from "@/lib/auth/logoutHandler";
import {
  coinApi,
  cartApi,
  wishlistApi,
  type ICartItem,
  type IWishlistItem,
  type CoinBalanceData,
} from "@/lib/api";

import { EdAppHeader, EdMobileDrawer, EdSubformeLogo } from "@/components/editorial";
import { SpiderModal, SettingsModal, FullPageLoader } from "@/components";

const TABS = [
  { to: "/editorial/app", label: "Home", end: true },
  { to: "/editorial/app/services", label: "Services" },
  { to: "/editorial/app/dashboard", label: "Dashboard" },
  { to: "/editorial/app/subs", label: "Subs" },
  { to: "/editorial/app/bookings", label: "Bookings" },
];

const AppLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [spiderOpen, setSpiderOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const { data: coinsData, isLoading: coinsLoading } = useSWR<CoinBalanceData>(
    "coins/balance",
    () => coinApi.getBalance().then((res) => res.data),
    { revalidateOnFocus: false },
  );

  const { data: cart, isLoading: cartLoading } = useSWR<ICartItem[]>(
    "customer/cart",
    () => cartApi.getCart().then((res) => res.data.cart || []),
    { revalidateOnFocus: false },
  );

  const { data: wishlist = [] } = useSWR<IWishlistItem[]>(
    "customer/wishlist",
    () => wishlistApi.getWishlist().then((res) => res.data.wishlist || []),
    { revalidateOnFocus: false },
  );

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();

  const { isLoading, isError, role } = useRoleRedirect("/editorial/app");

  if (isLoading) {
    return <FullPageLoader text="Authenticating..." />;
  }

  if (isError || !role) {
    return <Navigate to="/editorial/login" replace />;
  }

  if (!cart || !coinsData) return <FullPageLoader text="Loading Data..." />;

  const handleLogOut = () => {
    if (isLoggingOut) return;
    handleLogout(setIsLoggingOut, navigate, false);
  };

  const cartTotalQty = (cart ?? []).reduce((acc, item) => acc + (item.qty || 1), 0);
  const pinnedCount = wishlist.length;

  return (
    <>
      <div className="min-h-screen bg-paper text-ink flex flex-col">
        <EdAppHeader
          tabs={TABS}
          cartCount={cartTotalQty}
          pinnedCount={pinnedCount}
          coins={coinsData?.balance ?? 0}
          isLoggingOut={isLoggingOut}
          onLogout={handleLogOut}
          onOpenSpider={() => setSpiderOpen(true)}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <EdMobileDrawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          tabs={TABS}
          cartCount={cartTotalQty}
          pinnedCount={pinnedCount}
          coins={coinsData?.balance ?? 0}
          onLogout={handleLogOut}
          onOpenSpider={() => setSpiderOpen(true)} // NEW
        />

        <main className="flex-1">
          <Outlet />
        </main>

        <footer className="border-t-2 border-ink bg-paper-deep">
          <div className="max-w-6xl mx-auto px-6 py-4 font-mono-display text-xs uppercase tracking-wider text-muted-foreground flex items-center justify-between flex-wrap gap-3">
            <span>
              &copy; <EdSubformeLogo inline className="text-sm !normal-case" /> &trade;{" "}
              {new Date().getFullYear()} · Editorial Ledger Vol. I
            </span>
            <div className="flex items-center gap-4">
              <Link to="/editorial/app/voucher" className="hover:text-ink transition-colors">
                Rewards
              </Link>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="uppercase tracking-wider hover:text-ink transition-colors"
              >
                Help &amp; settings
              </button>
            </div>
          </div>
        </footer>

        <SpiderModal open={spiderOpen} onOpenChange={setSpiderOpen} />
        <SettingsModal open={settingsOpen} onOpenChange={setSettingsOpen} />
      </div>
    </>
  );
};

export default AppLayout;
