import { authApi } from "@/lib/api/auth.api";
import { isEditorialPath } from "@/lib/skin/paths";
import { toast } from "sonner";
import { queryClient } from "@/lib/query-client";
import { mutate } from "swr";

/**
 * Shared helper function to handle logout logic across the application.
 * Derives destination path from the current URL to preserve skin context,
 * with optional fallback support.
 */
export const handleLogout = async (
  setIsLoggingOut: (loading: boolean) => void,
  navigate: (path: string, options?: { replace: boolean }) => void,
  useV3Redirect?: boolean,
) => {
  setIsLoggingOut(true);

  try {
    await authApi.logout();
    toast.success("Signed out");

    // clear SWR cache
    mutate(() => true, undefined, { revalidate: false });

    // clear React Query cache
    queryClient.clear();
    localStorage.clear();

    const currentPath = typeof window !== "undefined" ? window.location.pathname : "";
    let destination = "/";

    if (isEditorialPath(currentPath)) {
      destination = "/editorial";
    } else if (currentPath.startsWith("/admin")) {
      destination = "/admin/login";
    } else if (useV3Redirect !== undefined) {
      destination = useV3Redirect ? "/" : "/editorial";
    }

    navigate(destination, {
      replace: true,
    });
  } catch {
    toast.error("Logout failed. Check connection and try again");
  } finally {
    setIsLoggingOut(false);
  }
};
