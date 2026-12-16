/**
 * Skin-aware path helpers. Customer and vendor routes exist twice:
 * modern at "/app", "/vendor", ... and editorial under "/editorial/...".
 * Admin routes are skin-free and are never rewritten.
 */
export type UIVersion = "editorial" | "modern";

const EDITORIAL_PREFIX = /^\/editorial(?=\/|\?|#|$)/;
const SKIN_FREE = /^\/admin(?=\/|\?|#|$)/;

export const isEditorialPath = (path: string) => EDITORIAL_PREFIX.test(path);

/** Rewrite an internal path into the target skin's namespace. */
export const mapPath = (path: string, target: UIVersion): string => {
  if (!path.startsWith("/") || path.startsWith("//")) return path; // external / relative
  const stripped = path.replace(EDITORIAL_PREFIX, "") || "/";
  if (SKIN_FREE.test(stripped)) return stripped;
  if (target === "modern") return stripped;
  if (stripped === "/") return "/editorial";
  return /^[?#]/.test(stripped) ? `/editorial${stripped}` : `/editorial${stripped}`;
};

export const versionFromPath = (pathname: string): UIVersion =>
  isEditorialPath(pathname) ? "editorial" : "modern";
