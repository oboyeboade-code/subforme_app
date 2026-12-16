import { useContext } from "react";
import { UIVersionContext } from "./uiversion-context";

export const useUIVersion = () => {
  const ctx = useContext(UIVersionContext);
  if (!ctx) throw new Error("useUIVersion must be used within UIVersionProvider");
  return ctx;
};
