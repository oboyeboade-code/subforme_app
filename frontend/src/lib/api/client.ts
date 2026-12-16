// Empty by default: the browser calls /api/... on the frontend's own domain and
// Vercel (vercel.json) or the Vite dev server (vite.config.ts) forwards it to the
// backend. Keeping the API same-origin makes the auth cookie first-party, so
// Safari and Incognito don't block it.
const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").replace(/\/$/, "");

export type ApiResponse<TData> = {
  status: "success" | "error";
  message?: string;
  data: TData;
};

export interface PaginationMetadata {
  nextCursor: string | null;
  hasMore: boolean;
  totalCount: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMetadata;
  [key: string]: unknown;
}

export interface AdminListParams {
  cursor?: string;
  limit?: number | string;
  search?: string;
  status?: string;
  category?: string;
  isActive?: boolean | string;
  all?: boolean | string;
  paginate?: boolean | string;
  [key: string]: unknown;
}

export function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "") {
      searchParams.append(key, String(val));
    }
  }
  const str = searchParams.toString();
  return str ? `?${str}` : "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export function extractItems<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (isRecord(data) && Array.isArray(data.items)) return data.items as T[];
  return [];
}

export function extractPagination(data: unknown): PaginationMetadata {
  if (isRecord(data) && isRecord(data.pagination)) {
    const pagination = data.pagination;
    return {
      nextCursor: typeof pagination.nextCursor === "string" ? pagination.nextCursor : null,
      hasMore: Boolean(pagination.hasMore),
      totalCount: Number(pagination.totalCount) || 0,
    };
  }
  const items = extractItems(data);
  return {
    nextCursor: null,
    hasMore: false,
    totalCount: items.length,
  };
}

type ErrorResponse = {
  status?: "success" | "error";
  message?: string;
  data?: unknown;
};

async function tryFetch(input: RequestInfo, init?: RequestInit): Promise<Response | null> {
  try {
    return await fetch(input, { credentials: "include", ...init });
  } catch {
    return null;
  }
}

export async function apiRequest<TData>(
  path: string,
  init?: RequestInit,
): Promise<ApiResponse<TData>> {
  const res = await tryFetch(`${API_URL}${path}`, init);
  if (!res) throw new Error("Network error. Check your connection and API URL.");

  const contentType = res.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? ((await res.json().catch(() => null)) as ApiResponse<TData> | ErrorResponse | null)
    : null;

  if (!res.ok || !body || body.status === "error") {
    const message = body && "message" in body ? body.message : undefined;
    throw new Error(message || `Request failed (${res.status})`);
  }

  return body as ApiResponse<TData>;
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: "DELETE" }),
};
