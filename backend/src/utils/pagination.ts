// utils/pagination.ts
// Cursor-based pagination helpers for Mongoose queries.

import type { Model, PopulateOptions } from "mongoose";

export type FilterQuery<T> = Record<string, unknown> & Partial<Record<keyof T, unknown>>;

export interface PaginationMetadata {
  nextCursor: string | null;
  hasMore: boolean;
  totalCount: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMetadata;
}

export interface PaginationQueryOptions {
  cursor?: string;
  limit?: number | string;
  search?: string;
  all?: string;
  paginate?: string;
  [key: string]: unknown;
}

interface PaginateOptions {
  cursor?: string;
  limit?: number | string;
  defaultLimit?: number;
  maxLimit?: number;
  select?: string;
  populate?: string | string[] | PopulateOptions | PopulateOptions[];
}

const MAX_LIMIT = 100;

const encodeCursor = (createdAt: Date, id: unknown): string =>
  Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id: String(id) })).toString(
    "base64url",
  );

const decodeCursor = (cursor: string): { createdAt: Date; id: string } | null => {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime()) || !parsed.id) return null;
    return { createdAt, id: String(parsed.id) };
  } catch {
    return null;
  }
};

/** Escape user input before embedding it in a RegExp. */
export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Cursor-paginate a Mongoose model, sorted by createdAt desc (newest first).
 * The cursor encodes the last item's (createdAt, _id) so pages stay stable
 * while data changes.
 */
export async function paginateQuery<T>(
  model: Model<T>,
  baseFilter: FilterQuery<T>,
  options: PaginateOptions = {},
): Promise<PaginatedResult<T>> {
  const limit = Math.min(
    Math.max(Number(options.limit) || options.defaultLimit || 20, 1),
    options.maxLimit ?? MAX_LIMIT,
  );

  const filter: Record<string, unknown> = { ...baseFilter };
  const cursor = options.cursor ? decodeCursor(options.cursor) : null;
  if (cursor) {
    filter.$or = [
      { createdAt: { $lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
    ];
  }

  let query = model
    .find(filter as any)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1);

  if (options.select) query = query.select(options.select);
  if (options.populate) query = query.populate(options.populate as any);

  const [docs, totalCount] = await Promise.all([
    query.lean(),
    model.countDocuments(baseFilter as any),
  ]);

  const hasMore = docs.length > limit;
  const items = hasMore ? docs.slice(0, limit) : docs;
  const last = items[items.length - 1] as any;

  return {
    items: items as T[],
    pagination: {
      nextCursor: hasMore && last ? encodeCursor(last.createdAt, last._id) : null,
      hasMore,
      totalCount,
    },
  };
}
