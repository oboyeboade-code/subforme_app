import { createContext } from "react";
import { mapPath, type UIVersion } from "@/lib/skin/paths";

export interface UIVersionContextValue {
  version: UIVersion;
  setVersion: (v: UIVersion) => void;
  mapPath: (path: string, target: UIVersion) => string;
}

export const UIVersionContext = createContext<UIVersionContextValue | null>(null);
export { mapPath };
