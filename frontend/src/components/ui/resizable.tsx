
import type { PropsWithChildren } from "react";
type ResizableProps = PropsWithChildren<Record<string, unknown>>;

export const ResizablePanelGroup = (props: ResizableProps) => props.children ?? null;
export const ResizablePanel = (props: ResizableProps) => props.children ?? null;
export const ResizableHandle = () => null;
