type Role = "customer" | "vendor" | "admin" | "super-admin";

type GetRouteParams = {
  role: Role;
  useModern?: boolean;
  preferredSkin?: "modern" | "editorial";
};

export function getRouteForRole({
  role,
  useModern = false,
  preferredSkin,
}: GetRouteParams): string {
  const isModern = preferredSkin ? preferredSkin === "modern" : useModern;
  switch (role) {
    case "customer":
      return isModern ? "/app" : "/editorial/app";

    case "vendor":
      return isModern ? "/vendor" : "/editorial/vendor";

    case "admin":
    case "super-admin":
      return "/admin";

    default:
      throw new Error(`Unknown role: ${role}`);
  }
}
