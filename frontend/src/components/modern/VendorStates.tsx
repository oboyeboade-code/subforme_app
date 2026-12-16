import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const VendorSkeleton = ({ className = "" }: { className?: string }) => (
  <div className={cn("animate-pulse bg-muted rounded-full", className)} aria-hidden />
);

/** Hero block */
export const VendorHeroSkeleton = () => {
  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
      <div className="md:col-span-2 modern-card p-6 space-y-4">
        <VendorSkeleton className="h-3 w-24" />
        <VendorSkeleton className="h-10 md:h-14 w-2/3 rounded-xl" />
        <VendorSkeleton className="h-4 w-3/4" />
        <div className="flex gap-2 pt-2">
          <VendorSkeleton className="h-6 w-20 rounded-full" />
          <VendorSkeleton className="h-6 w-24 rounded-full" />
          <VendorSkeleton className="h-6 w-28 rounded-full" />
        </div>
      </div>
      <aside className="modern-card p-5 space-y-4">
        <VendorSkeleton className="h-3 w-24" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-baseline justify-between border-b border-border pb-3">
            <VendorSkeleton className="h-3 w-24" />
            <VendorSkeleton className="h-4 w-12" />
          </div>
        ))}
      </aside>
    </section>
  );
};

/** Stat cards grid */
export const VendorStatsSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="modern-card p-5 space-y-3">
        <VendorSkeleton className="h-3 w-20" />
        <VendorSkeleton className="h-7 w-28 rounded-lg" />
        <VendorSkeleton className="h-3 w-16" />
      </div>
    ))}
  </div>
);

/** Section header placeholder */
export const VendorSectionSkeleton = ({ titleWidth = "w-32" }: { titleWidth?: string }) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between">
      <VendorSkeleton className={`h-5 ${titleWidth}`} />
      <VendorSkeleton className="h-4 w-16" />
    </div>
    <div className="modern-card p-6 space-y-3">
      <VendorSkeleton className="h-4 w-full" />
      <VendorSkeleton className="h-4 w-5/6" />
      <VendorSkeleton className="h-4 w-2/3" />
    </div>
  </div>
);

export const VendorEmptyState = ({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) => (
  <div className="modern-card p-10 text-center flex flex-col items-center justify-center space-y-4">
    {icon && <div className="p-3 bg-muted rounded-2xl text-foreground">{icon}</div>}
    <div className="space-y-1 max-w-sm">
      <h3 className="font-modern-display text-lg font-semibold text-foreground">{title}</h3>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
    {action && <div className="pt-2">{action}</div>}
  </div>
);

export const VendorErrorState = ({
  message = "Failed to load vendor data",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) => (
  <div className="modern-card p-8 border-destructive/20 text-center space-y-4">
    <p className="text-sm text-destructive">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="text-xs font-semibold px-4 py-2 bg-destructive/10 text-destructive hover:bg-destructive/20 rounded-xl transition-colors"
      >
        Try again
      </button>
    )}
  </div>
);
