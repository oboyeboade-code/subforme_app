import { useState, useMemo } from "react";
import useSWR from "swr";
import {
  Rule,
  MaisonEyebrow,
  MonoTag,
  UnderlineTabs,
  DataTable,
  SectionHead,
  MaisonInput,
} from "@/components/admin/AdminMaison";
import {
  MissionMasthead,
  StatStrip,
  TableSurface,
  BentoCell,
  FilterBar,
} from "@/components/admin/AdminMaisonPlus";
import { RowsSkeleton, AdminEmptyState } from "@/components/admin/AdminStates";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  serviceApi,
  vendorBusinessApi,
  adminApi,
  homeApi,
  extractItems,
  extractPagination,
  type ServiceCode,
  type AdminService as Service,
  type ProviderCategory,
  type AdminListParams,
} from "@/lib/api/";
import { useAdminList } from "@/hooks/useAdminPagination";
import { X, Tag, Search, Loader2 } from "lucide-react";

/* ─────────────────────────────────────────────────────────────
 * AdminServices — catalog management with editorial layout.
 * Cursor-paginated with server-side search and category filtering.
 * ───────────────────────────────────────────────────────────── */

const CODES_KEY = "/admin/codes";
const codesFetcher = () =>
  serviceApi.getServiceCodes({ limit: 100 }).then((r) => extractItems<ServiceCode>(r.data));

const fetchServices = async (params: AdminListParams) => {
  const r = await serviceApi.getAllServicesAdmin(params);
  return {
    items: extractItems<Service>(r.data),
    pagination: extractPagination(r.data),
  };
};

const ServiceDetailModal = ({
  service,
  codesForService,
  onClose,
}: {
  service: Service | null;
  codesForService: ServiceCode[];
  onClose: () => void;
}) => {
  const grouped = useMemo(() => {
    const m = new Map<string, { email: string; qty: number }>();
    for (const c of codesForService) {
      const u = typeof c.userId === "object" && c.userId ? c.userId : null;
      const email = u?.email ?? "Unknown";
      if (m.has(email)) m.get(email)!.qty += 1;
      else m.set(email, { email, qty: 1 });
    }
    return Array.from(m.values()).sort((a, b) => b.qty - a.qty);
  }, [codesForService]);

  return (
    <Dialog open={!!service} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-paper border-ink/15 rounded-[6px]">
        <DialogHeader>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <div className="min-w-0">
              <MaisonEyebrow>Service detail</MaisonEyebrow>
              <DialogTitle className="font-modern-display text-2xl md:text-3xl tracking-[-0.01em] mt-2 text-ink truncate">
                {service?.name}
              </DialogTitle>
              <DialogDescription className="mt-1 text-ink/55">
                Customer distribution and code ledger.
              </DialogDescription>
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-ink/5 rounded-lg shrink-0"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <StatStrip
            items={[
              {
                label: "Price",
                value: service?.priceNaira ? `₦${service.priceNaira.toLocaleString()}` : "—",
              },
              { label: "Category", value: service?.category ?? "—" },
              { label: "Codes issued", value: codesForService.length.toLocaleString() },
            ]}
          />

          <div>
            <SectionHead title="Customer distribution" />
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {grouped.length === 0 ? (
                <p className="text-sm text-ink/50 py-8 text-center">No codes issued yet.</p>
              ) : (
                grouped.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 border border-ink/10 rounded-[4px]"
                  >
                    <p className="text-sm text-ink truncate min-w-0">{item.email}</p>
                    <MonoTag tone="blue">{item.qty} codes</MonoTag>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const AdminServices = () => {
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<ProviderCategory | "All">("All");

  const { data: categories = [] } = useSWR("/categories", () =>
    homeApi.getCategories().then((r) => r.data.map((item) => item.name)),
  );
  const { data: overview } = useSWR("/admin/overview", () =>
    adminApi.getOverview().then((r) => r.data),
  );
  const { data: codes = [] } = useSWR<ServiceCode[]>(CODES_KEY, codesFetcher);

  const {
    items: services,
    isLoading: servicesLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error: servicesError,
    loadMore,
  } = useAdminList<Service>(fetchServices, {
    search,
    category: activeCat,
    limit: 24,
  });

  const vendorIds = useMemo(
    () => [...new Set(services.map((s) => s.vendorBusinessId?._id).filter(Boolean))],
    [services],
  );

  const { data: vendorMap = {} } = useSWR(
    vendorIds.length > 0 ? `/vendors-batch-${vendorIds.join(",")}` : null,
    async () => {
      const vendors = await Promise.all(
        vendorIds.map((id) =>
          vendorBusinessApi
            .getVendorById(id)
            .then((r) => r.data)
            .catch(() => null),
        ),
      );
      const map: Record<string, string> = {};
      vendors.forEach((v, i) => {
        if (v?.vendor) {
          map[vendorIds[i]] = v.vendor.businessName;
        }
      });
      return map;
    },
  );

  const categoryTabs = [
    { key: "All" as const, label: "All", count: totalCount },
    ...categories.map((cat: string) => ({
      key: cat as ProviderCategory,
      label: cat,
    })),
  ];

  const stats = useMemo(() => {
    const total = overview?.servicesCount ?? totalCount;
    return [
      { label: "Total catalog", value: total.toLocaleString(), hint: "Published listings" },
      {
        label: "Current view",
        value: totalCount.toLocaleString(),
        hint: activeCat === "All" && !search ? "All services" : "Filtered result",
      },
      { label: "Loaded", value: services.length.toLocaleString(), hint: "In memory" },
      { label: "Categories", value: categories.length.toLocaleString(), hint: "Discoverable" },
    ];
  }, [overview, totalCount, activeCat, search, services.length, categories.length]);

  const codesForSelectedService = selectedService
    ? codes.filter((c) => {
        const sid = typeof c.serviceId === "string" ? c.serviceId : c.serviceId?._id;
        return sid === selectedService._id;
      })
    : [];

  const columns = [
    {
      key: "name",
      label: "Service",
      width: "36%",
      render: (row: Service) => {
        const vId = row.vendorBusinessId?._id;
        const vName = vId
          ? vendorMap[vId] ||
            (row.vendorBusinessId as { businessName?: string })?.businessName ||
            "Loading…"
          : "Unknown vendor";
        return (
          <div className="min-w-0">
            <p className="font-medium text-ink truncate">{row.name}</p>
            <p className="text-xs text-ink/55 mt-1 truncate">{vName}</p>
          </div>
        );
      },
    },
    {
      key: "category",
      label: "Category",
      width: "20%",
      render: (row: Service) => <MaisonEyebrow>{row.category}</MaisonEyebrow>,
    },
    {
      key: "activeCodeCount",
      label: "Status",
      width: "14%",
      render: (row: Service) => (
        <span
          className={`text-xs font-mono uppercase tracking-wider ${row.isActive ? "text-green-700" : "text-ink/40"}`}
        >
          {row.isActive ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "priceNaira",
      label: "Price",
      width: "20%",
      render: (row: Service) => (
        <span className="inline-flex items-center gap-1.5 text-sm text-ink font-medium">
          <Tag className="h-3.5 w-3.5 text-ink/40" />₦{row.priceNaira.toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <MissionMasthead
        index="IV"
        section="Platform"
        title="Services"
        description="Service catalog: pricing, availability, and per-listing redemption flow."
      />

      <StatStrip items={stats} />

      <FilterBar>
        <MaisonInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search services by name or description…"
          icon={<Search className="h-4 w-4" />}
        />
      </FilterBar>

      <section>
        <UnderlineTabs
          layoutId="service-tabs"
          tabs={categoryTabs}
          value={activeCat}
          onChange={(v) => setActiveCat(v)}
        />
      </section>

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <MaisonEyebrow>
            {totalCount} Service{totalCount !== 1 ? "s" : ""}
            {services.length < totalCount && (
              <span className="text-ink/45 font-normal ml-2">({services.length} loaded)</span>
            )}
          </MaisonEyebrow>
          <MaisonEyebrow tone="muted">Click a row to inspect codes</MaisonEyebrow>
        </div>

        {servicesLoading && (
          <BentoCell>
            <RowsSkeleton count={6} />
          </BentoCell>
        )}
        {!servicesLoading && servicesError && (
          <AdminEmptyState
            index="00"
            title="Unable to load services"
            hint="Try refreshing or contact support."
          />
        )}
        {!servicesLoading && !servicesError && services.length === 0 && (
          <AdminEmptyState
            index="—"
            title="No services found"
            hint="Try a different search or category."
          />
        )}
        {!servicesLoading && !servicesError && services.length > 0 && (
          <TableSurface>
            <DataTable
              columns={columns}
              data={services}
              onRowClick={(row) => setSelectedService(row)}
            />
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
                  Loading more services…
                </>
              ) : (
                <>Load more services ({totalCount - services.length} remaining)</>
              )}
            </button>
          </div>
        )}
      </section>

      <ServiceDetailModal
        service={selectedService}
        codesForService={codesForSelectedService}
        onClose={() => setSelectedService(null)}
      />

      <Rule weight="hair" />
    </div>
  );
};

export default AdminServices;
