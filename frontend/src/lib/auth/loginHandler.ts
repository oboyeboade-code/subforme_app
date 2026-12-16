import { toast } from "@/hooks/use-toast";
import type { NavigateFunction } from "react-router-dom";
import type { QueryClient } from "@tanstack/react-query";
import { authApi, type ApiResponse, type LoginResponse } from "@/lib/api/";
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

type CompleteLoginOptions = {
  expectedRole: Role | Role[];
  navigate: NavigateFunction;
  queryClient: QueryClient;
  successMessage?: string;
  useModern?: boolean;
  setVersion?: (v: UIVersion) => void;
};

async function completeLogin(
  res: ApiResponse<LoginResponse>,
  {
    expectedRole,
    navigate,
    queryClient,
    successMessage = "Welcome back",
    useModern = false,
    setVersion,
  }: CompleteLoginOptions,
) {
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
}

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
    await completeLogin(res, {
      expectedRole,
      navigate,
      queryClient,
      successMessage,
      useModern,
      setVersion,
    });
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

export async function handleGuestLogin({
  role,
  setLoading,
  navigate,
  queryClient,
  useModern = true,
  setVersion,
}: Omit<LoginParams, "email" | "password" | "expectedRole" | "successMessage"> & { role: Role }) {
  try {
    setLoading(true);

    const res = await authApi.demoLogin(role);
    await completeLogin(res, {
      expectedRole: role,
      navigate,
      queryClient,
      successMessage: `Logged in as ${role}`,
      useModern,
      setVersion,
    });
  } catch (err: unknown) {
    toast({
      title: "Demo login failed",
      description: errorMessage(err, "Demo login is not available right now."),
      variant: "destructive",
    });
  } finally {
    setLoading(false);
  }
}
