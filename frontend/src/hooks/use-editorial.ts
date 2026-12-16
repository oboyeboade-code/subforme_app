import { useCallback } from "react";
import { useLocation } from "react-router-dom";
import { isEditorialPath, mapPath } from "@/lib/skin/paths";

/**
 * Skin-aware link helper. Write paths in their base form ("/app/services")
 * and pass them through pathFor(); on editorial pages they become
 * "/editorial/app/services", on modern pages they stay as written.
 * Admin paths are never rewritten.
 */
export const useEditorial = () => {
  const { pathname } = useLocation();
  const isEditorial = isEditorialPath(pathname);
  const pathFor = useCallback(
    (path: string) => mapPath(path, isEditorial ? "editorial" : "modern"),
    [isEditorial],
  );
  return { isEditorial, pathFor };
};
