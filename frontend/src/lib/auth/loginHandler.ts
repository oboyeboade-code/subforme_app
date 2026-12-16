import { toast } from "@/hooks/use-toast";
import type { NavigateFunction } from "react-router-dom";
import type { QueryClient } from "@tanstack/react-query";
import { authApi } from "@/lib/api/";
import { getRouteForRole } from "@/lib/auth/routes";
import { errorMessage } from "@/lib/utils";
import type { UIVersion } from "@/lib/skin/paths";

type Role = "customer" | "vendor" | "admin" | "super-admin";

type LoginParams = {
  email: string;
  password: string;
  expectedRole: Role | Role[];
  setLoading: (v: boolean) => void;
  navigate: NavigateFunction;
  queryClient: QueryClient;
  successMessage?: string;
  useModern?: boolean;
  setVersion?: (v: UIVersion) => void;
};

export async function handleLogin({
  email,
  password,
  expectedRole,
  setLoading,
  navigate,
  queryClient,
  successMessage = "Welcome back",
  useModern = false,
  setVersion,
}: LoginParams) {
  try {
    setLoading(true);

    const res = await authApi.login(email, password);
    const user = res.data;

    const acceptedRoles = Array.isArray(expectedRole) ? expectedRole : [expectedRole];
    if (!acceptedRoles.includes(user.role)) {
      toast({
        title: "Access denied",
        description: `This account does not have ${acceptedRoles.join(" or ")} access.`,
        variant: "destructive",
      });
      return;
    }

    await queryClient.invalidateQueries();

    toast({
      title: res.message || successMessage,
      description: "Welcome back",
    });

    // If the login page explicitly passed useModern (e.g. false for Editorial),
    // honor that entry context; otherwise respect the user's profile uiVersion.
    const resolvedModern = useModern !== undefined ? useModern : user.uiVersion === "modern";
    const route = getRouteForRole({
      role: user.role,
      useModern: resolvedModern,
      preferredSkin: resolvedModern ? "modern" : "editorial",
    });

    navigate(route, { replace: true });

    if (!acceptedRoles.includes("admin")) {
      setVersion?.(resolvedModern ? "modern" : "editorial");
    }
  } catch (err: unknown) {
    toast({
      title: "Error",
      description: errorMessage(err, "Something went wrong"),
      variant: "destructive",
    });
  } finally {
    setLoading(false);
  }
}

type DemoRole = Role;

type DemoCredentials = {
  email: string;
  password: string;
};

const getDemoCredentials = (role: DemoRole): DemoCredentials | null => {
  if (!import.meta.env.DEV) return null;

  const env = import.meta.env as Record<string, string | undefined>;
  const key = role.toUpperCase().replace("-", "_");
  const email = env[`VITE_DEMO_${key}_EMAIL`];
  const password = env[`VITE_DEMO_${key}_PASSWORD`];
  return email && password ? { email, password } : null;
};

export async function handleGuestLogin({
  role,
  setLoading,
  navigate,
  queryClient,
  useModern = true,
  setVersion,
}: Omit<LoginParams, "email" | "password" | "expectedRole" | "successMessage"> & { role: Role }) {
  const creds = getDemoCredentials(role);
  if (!creds) {
    toast({
      title: "Guest login is not configured",
      description:
        "Set the VITE_DEMO_* credentials in local development or use the normal login form.",
      variant: "destructive",
    });
    setLoading(false);
    return;
  }

  return handleLogin({
    email: creds.email,
    password: creds.password,
    expectedRole: role,
    setLoading,
    navigate,
    queryClient,
    successMessage: `Logged in as ${role}`,
    useModern,
    setVersion,
  });
}
