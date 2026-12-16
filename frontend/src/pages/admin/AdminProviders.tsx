import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import useSWR from "swr";
import {
  Rule,
  MaisonEyebrow,
  MaisonInput,
  StatusBadge,
  UnderlineTabs,
  DataTable,
  StatusDot,
} from "@/components/admin/AdminMaison";
import {
  MissionMasthead,
  StatStrip,
  FilterBar,
  TableSurface,
  SegmentToggle,
} from "@/components/admin/AdminMaisonPlus";
import { CardsSkeleton, AdminEmptyState } from "@/components/admin/AdminStates";
import { Card } from "@/components/modern/UI";
import {
  vendorBusinessApi,
  adminApi,
  homeApi,
  extractItems,
  extractPagination,
  type VendorBusiness,
  type Provider,
  type AdminListParams,
} from "@/lib/api/";
import { useAdminList } from "@/hooks/useAdminPagination";
import { Search, MapPin, Layers, Pause, Play, LayoutGrid, Rows3, Loader2 } from "lucide-react";

/* ─────────────────────────────────────────────────────────────
 * AdminProviders — vendor directory.
 * Toggle between editorial table and gallery (card) view.
 * Cursor-paginated with server-side search and category filtering.
 * ───────────────────────────────────────────────────────────── */

const adaptVendorToProvider = (v: VendorBusiness): Provider => {
  const [stateLoose = "—", countryLoose = "—"] = (v.address ?? "")
    .split(",")
    .map((s) => s.trim())
    .reverse();
  return {
    _id: v._id,
    id: v._id,
    name: v.businessName,
    category: v.category as string,
    state: stateLoose,
    country: countryLoose,
    services: v.serviceIds?.length ?? 0,
    status: v.status === "active" ? "active" : v.status === "suspended" ? "paused" : "pending",
  } as Provider;
};

export const ProviderCard = ({
  p,
  action,
}: {
  p: Omit<Provider, "_id">;
  action?: React.ReactNode;
}) => (
  <Card className="p-6 space-y-4">
    <div className="flex items-center justify-between">
      <MaisonEyebrow>{p.category}</MaisonEyebrow>
      <StatusDot tone={p.status === "active" ? "green" : "muted"} />
    </div>
    <div className="min-w-0">
      <div className="text-lg font-medium text-ink truncate">{p.name}</div>
      <div className="text-xs text-ink/55 flex items-center gap-1 mt-1">
        <MapPin className="w-3 h-3 shrink-0" />
        <span className="truncate">
          {p.state}, {p.country}
        </span>
      </div>
    </div>
    <Rule />
    <div className="flex items-center justify-between text-xs text-ink/65">
      <span className="flex items-center gap-1">
        <Layers className="w-3 h-3" /> {p.services} services
      </span>
      <span className="flex items-center gap-1 capitalize">
        {p.status === "active" ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
        {p.status}
      </span>
    </div>
    {action}
  </Card>
);

const fetchProviders = async (params: AdminListParams) => {
  const r = await vendorBusinessApi.getVendors(params);
  const rawItems = extractItems<VendorBusiness>(r.data);
  const items = rawItems.map(adaptVendorToProvider);
  return {
    items,
    pagination: extractPagination(r.data),
  };
};

const AdminProviders = () => {
  const { data: PROVIDER_CATEGORIES = [] } = useSWR("/categories", () =>
    homeApi.getCategories().then((r) => r.data),
  );
  const { data: overview } = useSWR("/admin/overview", () =>
    adminApi.getOverview().then((r) => r.data),
  );

  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string | "All">("All");
  const [view, setView] = useState<"table" | "cards">("table");

  const {
    items: providers,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error,
    loadMore,
  } = useAdminList<Provider>(fetchProviders, {
    search: query,
    category: activeCat,
    limit: 24,
  });

  const stats = useMemo(() => {
    const total = overview?.providersCount ?? totalCount;
    const active =
      overview?.activeProvidersCount ?? providers.filter((p) => p.status === "active").length;
    return [
      { label: "Total", value: total.toLocaleString(), hint: "All providers" },
      {
        label: "Active",
        value: active.toLocaleString(),
        hint: "Live storefronts",
        tone: "green" as const,
      },
      {
        label: "Current view",
        value: totalCount.toLocaleString(),
        hint: activeCat === "All" && !query ? "Total catalog" : "Matching query",
      },
      { label: "Loaded", value: providers.length.toLocaleString(), hint: "In memory" },
    ];
  }, [overview, totalCount, activeCat, query, providers]);

  const categoryTabs = [
    { key: "All" as const, label: "All", count: totalCount },
    ...PROVIDER_CATEGORIES.map((cat: { name: string } | string) => {
      const catName = typeof cat === "string" ? cat : cat.name;
      return {
        key: catName,
        label: catName,
      };
    }),
  ];

  const columns = [
    {
      key: "name",
      label: "Provider",
      width: "32%",
      render: (row: Provider) => (
        <div className="min-w-0">
          <p className="font-medium text-ink truncate">{row.name}</p>
          <p className="text-xs text-ink/55 flex items-center gap-1 mt-1 truncate">
            <MapPin className="w-3 h-3 shrink-0" /> {row.state}, {row.country}
          </p>
        </div>
      ),
    },
    {
      key: "category",
      label: "Category",
      width: "22%",
      render: (row: Provider) => <MaisonEyebrow>{row.category}</MaisonEyebrow>,
    },
    {
      key: "services",
      label: "Services",
      width: "16%",
      render: (row: Provider) => (
        <span className="inline-flex items-center gap-1.5 text-sm text-ink">
          <Layers className="w-4 h-4 text-ink/45" />
          {row.services}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      width: "20%",
      render: (row: Provider) => (
        <StatusBadge
          status={
            row.status === "active" ? "active" : row.status === "paused" ? "rejected" : "pending"
          }
          label={row.status}
          icon={
            row.status === "active" ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />
          }
        />
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <MissionMasthead
        index="III"
        section="Platform"
        title="Providers"
        description="Vendor directory: approved storefronts, onboarding queue, and operational state."
      />

      <StatStrip items={stats} />

      <FilterBar
        right={
          <SegmentToggle
            value={view}
            onChange={setView}
            options={[
              {
                key: "table",
                label: (
                  <span className="flex items-center gap-1.5">
                    <Rows3 className="h-3 w-3" /> Table
                  </span>
                ),
              },
              {
                key: "cards",
                label: (
                  <span className="flex items-center gap-1.5">
                    <LayoutGrid className="h-3 w-3" /> Gallery
                  </span>
                ),
              },
            ]}
          />
        }
      >
        <MaisonInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or location…"
          icon={<Search className="h-4 w-4" />}
        />
      </FilterBar>

      <section>
        <UnderlineTabs
          layoutId="provider-tabs"
          tabs={categoryTabs}
          value={activeCat}
          onChange={(v) => setActiveCat(v)}
        />
      </section>

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <MaisonEyebrow>
            {totalCount} Provider{totalCount !== 1 ? "s" : ""}
            {providers.length < totalCount && (
              <span className="text-ink/45 font-normal ml-2">({providers.length} loaded)</span>
            )}
          </MaisonEyebrow>
          <MaisonEyebrow tone="muted">
            {view === "table" ? "Table view" : "Gallery view"}
          </MaisonEyebrow>
        </div>

        {isLoading && <CardsSkeleton count={6} />}
        {!isLoading && error && (
          <AdminEmptyState
            index="00"
            title="Unable to load providers"
            hint="Try refreshing or contact support."
          />
        )}
        {!isLoading && !error && providers.length === 0 && (
          <AdminEmptyState
            index="—"
            title="No providers found"
            hint="Adjust filters or search terms."
          />
        )}

        {!isLoading && !error && providers.length > 0 && view === "table" && (
          <TableSurface>
            <DataTable
              columns={columns}
              data={providers}
              onRowClick={(row) => console.log("Provider selected:", row)}
            />
          </TableSurface>
        )}

        {!isLoading && !error && providers.length > 0 && view === "cards" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
          >
            {providers.map((p) => (
              <ProviderCard key={p.id} p={p} />
            ))}
          </motion.div>
        )}

        {hasMore && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={isLoadingMore}
              className="inline-flex items-center gap-2 rounded-full border border-ink px-5 py-2.5 text-sm font-medium hover:bg-ink hover:text-paper transition-colors disabled:opacity-50"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading more providers…
                </>
              ) : (
                <>Load more providers ({totalCount - providers.length} remaining)</>
              )}
            </button>
          </div>
        )}
      </section>

      <Rule weight="hair" />
    </div>
  );
};

export default AdminProviders;
