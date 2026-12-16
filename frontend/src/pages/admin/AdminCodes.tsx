import { useState, useMemo } from "react";
import useSWR from "swr";
import {
  Rule,
  MaisonEyebrow,
  MaisonButton,
  StatusBadge,
  DataTable,
  MaisonInput,
  Alert,
  UnderlineTabs,
} from "@/components/admin/AdminMaison";
import {
  MissionMasthead,
  StatStrip,
  FilterBar,
  TableSurface,
} from "@/components/admin/AdminMaisonPlus";
import {
  ListRowsSkeleton,
  AdminEmptyState,
} from "@/components/admin/AdminStates";
import { RefreshCw, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  serviceApi,
  adminApi,
  extractItems,
  extractPagination,
  type ServiceCode,
  type AdminService as Service,
  type AdminListParams,
} from "@/lib/api/";
import { useAdminList } from "@/hooks/useAdminPagination";

/* ─────────────────────────────────────────────────────────────
 * AdminCodes — redemption ledger.
 * Cursor-paginated with server-side search and status filtering.
 * ───────────────────────────────────────────────────────────── */

const SERVICES_KEY = "/admin/services";
const servicesFetcher = () =>
  serviceApi.getAllServicesAdmin({ limit: 100 }).then((r) => extractItems<Service>(r.data));

const fetchCodes = async (params: AdminListParams) => {
  const r = await serviceApi.getServiceCodes(params);
  return {
    items: extractItems<ServiceCode>(r.data),
    pagination: extractPagination(r.data),
  };
};

const codeEmail = (c: ServiceCode): string =>
  typeof c.userId === "object" && c.userId
    ? (c.userId as { email: string }).email
    : "Customer";

const codeIdentifier = (c: ServiceCode): string =>
  c.serv_code || c.auth_code || c._id;

const statusMap: Record<string, "active" | "expired" | "used" | "unknown"> = {
  active: "active",
  expired: "expired",
  voided: "expired",
  used: "used",
};

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "used", label: "Used" },
  { key: "expired", label: "Expired" },
];

const AdminCodes = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const { data: overview } = useSWR("/admin/overview", () =>
    adminApi.getOverview().then((r) => r.data),
  );
  const { data: services = [] } = useSWR<Service[]>(
    SERVICES_KEY,
    servicesFetcher,
  );

  const {
    items: codes,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error: codesErr,
    loadMore,
    refresh,
  } = useAdminList<ServiceCode>(fetchCodes, {
    search,
    status: statusFilter,
    limit: 40,
  });

  const serviceNameById = useMemo(() => {
    const m = new Map<string, string>();
    services.forEach((s) => m.set(s._id, s.name));
    return m;
  }, [services]);

  const handleRefreshCodes = async () => {
    setRefreshing(true);
    try {
      await serviceApi.refreshServiceCodes();
      await refresh();
      toast.success("Code statuses refreshed");
    } catch (e: unknown) {
      toast.error((e as Error)?.message ?? "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  };

  const stats = useMemo(() => {
    const total = overview?.codesCount ?? totalCount;
    return [
      {
        label: "Total codes",
        value: total.toLocaleString(),
        hint: "All-time issued",
      },
      {
        label: "Current view",
        value: totalCount.toLocaleString(),
        hint: statusFilter === "all" && !search ? "Full ledger" : "Filtered result",
      },
      {
        label: "Loaded",
        value: codes.length.toLocaleString(),
        hint: "In memory",
      },
      {
        label: "Status",
        value: statusFilter.toUpperCase(),
        hint: "Active filter",
        tone: statusFilter === "active" ? ("green" as const) : undefined,
      },
    ];
  }, [overview, totalCount, statusFilter, search, codes.length]);

  const columns = [
    {
      key: "serv_code",
      label: "Code",
      width: "22%",
      render: (row: ServiceCode) => (
        <p className="font-mono text-sm font-medium text-ink truncate">
          {codeIdentifier(row)}
        </p>
      ),
    },
    {
      key: "userId",
      label: "Customer",
      width: "25%",
      render: (row: ServiceCode) => (
        <p className="text-sm text-ink truncate">{codeEmail(row)}</p>
      ),
    },
    {
      key: "serviceId",
      label: "Service",
      width: "22%",
      render: (row: ServiceCode) => {
        const serviceId =
          typeof row.serviceId === "string"
            ? row.serviceId
            : row.serviceId?._id;

        const serviceName =
          (serviceId ? serviceNameById.get(serviceId) : undefined) ||
          (typeof row.serviceId === "object" && row.serviceId !== null
            ? (row.serviceId as { name?: string }).name
            : undefined) ||
          "Unknown";

        return (
          <p className="text-sm text-ink/75 truncate">{serviceName}</p>
        );
      },
    },
    {
      key: "expiryDate",
      label: "Expiry",
      width: "13%",
      render: (row: ServiceCode) => (
        <p className="text-sm text-ink/60">
          {row.expiresAt
            ? new Date(row.expiresAt).toLocaleDateString("en-GB")
            : "—"}
        </p>
      ),
    },
    {
      key: "status",
      label: "Status",
      width: "18%",
      render: (row: ServiceCode) => (
        <StatusBadge
          status={statusMap[row.status] || "unknown"}
          label={row.status || "Unknown"}
        />
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <MissionMasthead
        index="V"
        section="Platform"
        title="Redemption Codes"
        description="Full ledger of service codes — issued, active, redeemed, expired. Refresh syncs the latest expirations."
        actions={
          <MaisonButton
            variant="ghost"
            size="sm"
            onClick={handleRefreshCodes}
            disabled={refreshing}
          >
            <RefreshCw
              className={"h-4 w-4 " + (refreshing ? "animate-spin" : "")}
            />
            {refreshing ? "Refreshing…" : "Refresh status"}
          </MaisonButton>
        }
      />

      <StatStrip items={stats} />

      <div className="space-y-5">
        <FilterBar>
          <MaisonInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code or identifier…"
            icon={<Search className="h-4 w-4" />}
          />
        </FilterBar>

        <UnderlineTabs
          layoutId="code-status-tabs"
          tabs={STATUS_TABS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <MaisonEyebrow>
            {totalCount} Code{totalCount !== 1 ? "s" : ""}
            {codes.length < totalCount && (
              <span className="text-ink/45 font-normal ml-2">({codes.length} loaded)</span>
            )}
          </MaisonEyebrow>
          {search && (
            <MaisonEyebrow tone="muted">
              Filtered search
            </MaisonEyebrow>
          )}
        </div>

        {isLoading && <ListRowsSkeleton count={8} />}
        {!isLoading && codesErr && (
          <Alert
            type="error"
            title="Unable to load codes"
            message="Refresh or check connection."
          />
        )}
        {!isLoading && !codesErr && codes.length === 0 && (
          <AdminEmptyState
            index="—"
            title="No codes found"
            hint={
              search
                ? "Try adjusting your search terms."
                : "No codes match this status filter."
            }
          />
        )}
        {!isLoading && !codesErr && codes.length > 0 && (
          <TableSurface>
            <DataTable columns={columns} data={codes} />
          </TableSurface>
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
                  Loading more codes…
                </>
              ) : (
                <>Load more codes ({totalCount - codes.length} remaining)</>
              )}
            </button>
          </div>
        )}
      </section>

      <Rule weight="hair" />
    </div>
  );
};

export default AdminCodes;
