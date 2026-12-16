import { cn } from "@/lib/utils";

/**
 * Basic Editorial pulse block with sharp borders and ink tint
 */
export const VendorSkeleton = ({ className }: { className?: string }) => {
  return (
    <div
      className={cn(
        "animate-pulse border-2 border-ink/20 bg-ink/5 shadow-[2px_2px_0_0_hsl(var(--ink)/0.15)]",
        className
      )}
    />
  );
};

/**
 * Skeleton for the 3 summary metric cards (Earnings page / Dashboard)
 */
export const VendorTotalsSkeleton = () => {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="border-2 border-ink/30 bg-card p-5 space-y-3 shadow-[4px_4px_0_0_hsl(var(--ink)/0.15)]"
        >
          <VendorSkeleton className="h-3 w-24" />
          <VendorSkeleton className="h-10 w-36" />
          <VendorSkeleton className="h-6 w-28" />
        </div>
      ))}
    </div>
  );
};

/**
 * Skeleton for table/list rows in earnings breakdown
 */
export const VendorRowsSkeleton = ({ count = 5 }: { count?: number }) => {
  return (
    <div className="border-2 border-ink/30 divide-y-2 divide-ink/20 bg-card">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="grid grid-cols-12 items-center gap-3 px-4 py-3 md:px-6"
        >
          <div className="col-span-12 md:col-span-5 space-y-1.5">
            <VendorSkeleton className="h-4 w-44" />
            <VendorSkeleton className="h-3 w-28" />
          </div>
          <div className="col-span-4 md:col-span-2">
            <VendorSkeleton className="h-3 w-16" />
          </div>
          <div className="col-span-4 md:col-span-2">
            <VendorSkeleton className="h-3 w-16" />
          </div>
          <div className="col-span-4 md:col-span-3 flex justify-end">
            <VendorSkeleton className="h-5 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Grid skeleton matching the CodeCard layout
 */
export const VendorCardsSkeleton = ({ count = 3 }: { count?: number }) => {
  return (
    <div className="space-y-6">
      <div className="border-b-2 border-ink pb-2">
        <VendorSkeleton className="h-3 w-28" />
        <VendorSkeleton className="mt-2 h-7 w-48" />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="border-2 border-ink/30 bg-card p-4 space-y-4 shadow-[4px_4px_0_0_hsl(var(--ink)/0.15)]"
          >
            <div className="flex justify-between items-center">
              <VendorSkeleton className="h-3 w-20" />
              <VendorSkeleton className="h-4 w-12" />
            </div>
            <VendorSkeleton className="h-6 w-3/4" />
            <VendorSkeleton className="h-3 w-1/2" />
            <div className="space-y-2 pt-2">
              <VendorSkeleton className="h-8 w-full" />
              <VendorSkeleton className="h-8 w-full" />
            </div>
            <div className="flex justify-end pt-2">
              <VendorSkeleton className="h-7 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Hero skeleton matching VendorHome top grid
 */
export const VendorHeroSkeleton = () => {
  return (
    <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
      <div className="md:col-span-2 border-2 border-ink/30 bg-paper-deep p-6 shadow-[6px_6px_0_0_hsl(var(--ink)/0.15)] space-y-4">
        <VendorSkeleton className="h-3 w-24" />
        <VendorSkeleton className="h-14 md:h-20 w-3/4" />
        <VendorSkeleton className="h-6 w-full" />
        <VendorSkeleton className="h-4 w-1/2" />
      </div>

      <aside className="border-2 border-ink/30 bg-card p-5 shadow-[4px_4px_0_0_hsl(var(--ink)/0.15)] flex flex-col justify-between space-y-6">
        <div className="space-y-4">
          <VendorSkeleton className="h-3 w-28" />
          <div className="space-y-3">
            <VendorSkeleton className="h-6 w-full" />
            <VendorSkeleton className="h-6 w-full" />
            <VendorSkeleton className="h-6 w-full" />
          </div>
        </div>
        <VendorSkeleton className="h-9 w-full" />
      </aside>
    </section>
  );
};

/**
 * Editorial Empty state:
 * - Square, sharp 2px dashed border
 * - Hard offset shadow
 * - Mono uppercase label + Editorial display title
 */
export const VendorEmptyState = ({
  title = "No entries found",
  hint = "Check back later or adjust your filter criteria.",
  className,
}: {
  title?: string;
  hint?: string;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center border-2 border-dashed border-ink bg-card p-10 text-center shadow-[4px_4px_0_0_hsl(var(--ink))]",
        className
      )}
    >
      <p className="font-mono-display text-[11px] uppercase tracking-[0.25em] text-print-red">
        ▍ Ledger Empty
      </p>
      <h3 className="font-editorial mt-2 text-2xl font-semibold leading-tight text-ink md:text-3xl">
        {title}
      </h3>
      <p className="font-mono-display mt-2 max-w-sm text-xs uppercase tracking-[0.15em] text-ink/60">
        {hint}
      </p>
    </div>
  );
};
