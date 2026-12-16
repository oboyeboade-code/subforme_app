// lib/hooks/useAdminPagination.ts
// Cursor-paginated list hook shared by the admin pages.

import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminListParams, PaginationMetadata } from "@/lib/api/client";

export interface AdminListFetchResult<T> {
  items: T[];
  pagination: PaginationMetadata;
}

export type AdminListFetcher<T> = (params: AdminListParams) => Promise<AdminListFetchResult<T>>;

export interface UseAdminListOptions {
  search?: string;
  status?: string;
  /** Category filter; "All" or empty means no filter. */
  category?: string;
  limit?: number;
  /** Extra query params forwarded to the fetcher on every request. */
  params?: Record<string, string | number | boolean | undefined>;
  /** Debounce (ms) applied to search/filter changes before refetching. */
  debounceMs?: number;
}

export interface UseAdminListResult<T> {
  items: T[];
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  totalCount: number;
  error: string | null;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  updateItem: (id: string, update: Partial<T> | ((item: T) => T)) => void;
}

const getErrorMessage = (e: unknown): string =>
  (e as { response?: { data?: { message?: string } }; message?: string })?.response?.data
    ?.message ??
  (e as Error)?.message ??
  "Something went wrong";

/**
 * Drives a cursor-paginated admin list: initial load, "load more",
 * refresh, and in-place item updates. Refetches (debounced) whenever
 * search/status/limit change.
 */
export function useAdminList<T extends { _id: string }>(
  fetcher: AdminListFetcher<T>,
  options: UseAdminListOptions = {},
): UseAdminListResult<T> {
  const { search = "", status, category, limit = 24, params, debounceMs = 350 } = options;

  const [items, setItems] = useState<T[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guards against out-of-order responses when filters change quickly.
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const buildParams = useCallback(
    (cursor?: string): AdminListParams => ({
      ...paramsRef.current,
      search: search.trim() || undefined,
      status: status && status !== "all" ? status : undefined,
      category: category && category !== "All" && category !== "all" ? category : undefined,
      limit,
      cursor,
    }),
    [search, status, category, limit],
  );

  const load = useCallback(
    async (cursor: string | null, append: boolean) => {
      const id = ++requestId.current;
      if (append) setIsLoadingMore(true);
      else setIsLoading(true);
      setError(null);

      try {
        const result = await fetcherRef.current(buildParams(cursor ?? undefined));
        if (id !== requestId.current) return; // stale response

        setItems((prev) => {
          if (!append) return result.items;
          const seen = new Set(prev.map((i) => i._id));
          return [...prev, ...result.items.filter((i) => !seen.has(i._id))];
        });
        setNextCursor(result.pagination.nextCursor);
        setHasMore(result.pagination.hasMore);
        setTotalCount(result.pagination.totalCount);
      } catch (e) {
        if (id !== requestId.current) return;
        setError(getErrorMessage(e));
      } finally {
        if (id === requestId.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [buildParams],
  );

  // Initial load + refetch when filters change (debounced).
  useEffect(() => {
    const timer = setTimeout(() => {
      void load(null, false);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [load, debounceMs]);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading || isLoadingMore || !nextCursor) return;
    await load(nextCursor, true);
  }, [hasMore, isLoading, isLoadingMore, nextCursor, load]);

  const refresh = useCallback(async () => {
    await load(null, false);
  }, [load]);

  const updateItem = useCallback(
    (id: string, update: Partial<T> | ((item: T) => T)) => {
      setItems((prev) =>
        prev.map((item) =>
          item._id === id
            ? typeof update === "function"
              ? (update as (item: T) => T)(item)
              : { ...item, ...update }
            : item,
        ),
      );
    },
    [],
  );

  return {
    items,
    setItems,
    isLoading,
    isLoadingMore,
    hasMore,
    totalCount,
    error,
    loadMore,
    refresh,
    updateItem,
  };
}

export default useAdminList;
