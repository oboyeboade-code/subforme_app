import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthGuard } from "@/hooks/use-auth-guard";
import { getRouteForRole } from "@/lib/auth/routes";

type RoleRedirectOptions = {
  allowedRoles: string[];
  redirectPath: string;
};

export const useRoleRedirect = (
  allowedPathOrOptions: string | RoleRedirectOptions,
  useModern = false,
) => {
  const navigate = useNavigate();
  const { data: res, isLoading, isError } = useAuthGuard();
  const options =
    typeof allowedPathOrOptions === "string"
      ? {
          allowedRoles: allowedPathOrOptions.includes("vendor")
            ? ["vendor"]
            : allowedPathOrOptions.includes("admin")
              ? ["admin", "super-admin"]
              : ["customer"],
          redirectPath: allowedPathOrOptions,
        }
      : allowedPathOrOptions;
  const role = res?.data;

  useEffect(() => {
    if (isLoading) return;

    if (isError || !role) {
      const loginRoute = options.allowedRoles.includes("admin")
        ? "/admin/login"
        : options.allowedRoles.includes("vendor")
          ? useModern
            ? "/vendor-login"
            : "/editorial/vendor-login"
          : useModern
            ? "/login"
            : "/editorial/login";

      navigate(loginRoute, { replace: true });
      return;
    }

    if (!options.allowedRoles.includes(role)) {
      const correctRoute = getRouteForRole({ role, useModern });
      if (correctRoute !== options.redirectPath) {
        navigate(correctRoute, { replace: true });
      }
      return;
    }
  }, [
    role,
    isLoading,
    isError,
    navigate,
    options.redirectPath,
    options.allowedRoles,
    useModern,
  ]);

  return {
    isLoading,
    isError,
    role,
    isAuthorized: Boolean(role && options.allowedRoles.includes(role)),
  };
};
