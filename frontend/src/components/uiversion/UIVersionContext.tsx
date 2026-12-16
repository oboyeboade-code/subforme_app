import { ReactNode, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { mapPath, versionFromPath, type UIVersion } from "@/lib/skin/paths";
import { UIVersionContext, type UIVersionContextValue } from "./uiversion-context";

export type { UIVersion };

export const UIVersionProvider = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const [version, setVersionState] = useState<UIVersion>(() => versionFromPath(pathname));

  // The URL is the source of truth: entering /editorial/* always means editorial,
  // and customer/vendor routes outside it mean modern. Admin is skin-free, so it
  // leaves the current version untouched.
  useEffect(() => {
    if (/^\/admin(\/|$)/.test(pathname)) return;
    setVersionState(versionFromPath(pathname));
  }, [pathname]);

  const value: UIVersionContextValue = {
    version,
    setVersion: (v) => setVersionState(v),
    mapPath,
  };

  return <UIVersionContext.Provider value={value}>{children}</UIVersionContext.Provider>;
};

