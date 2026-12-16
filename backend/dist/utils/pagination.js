// utils/pagination.ts
// Cursor-based pagination helpers for Mongoose queries.
const MAX_LIMIT = 100;
const encodeCursor = (createdAt, id) => Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id: String(id) })).toString("base64url");
const decodeCursor = (cursor) => {
    try {
        const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
        const createdAt = new Date(parsed.createdAt);
        if (Number.isNaN(createdAt.getTime()) || !parsed.id)
            return null;
        return { createdAt, id: String(parsed.id) };
    }
    catch {
        return null;
    }
};
/** Escape user input before embedding it in a RegExp. */
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * Cursor-paginate a Mongoose model, sorted by createdAt desc (newest first).
 * The cursor encodes the last item's (createdAt, _id) so pages stay stable
 * while data changes.
 */
export async function paginateQuery(model, baseFilter, options = {}) {
    const limit = Math.min(Math.max(Number(options.limit) || options.defaultLimit || 20, 1), options.maxLimit ?? MAX_LIMIT);
    const filter = { ...baseFilter };
    const cursor = options.cursor ? decodeCursor(options.cursor) : null;
    if (cursor) {
        filter.$or = [
            { createdAt: { $lt: cursor.createdAt } },
            { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
        ];
    }
    let query = model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1);
    if (options.select)
        query = query.select(options.select);
    if (options.populate)
        query = query.populate(options.populate);
    const [docs, totalCount] = await Promise.all([
        query.lean(),
        model.countDocuments(baseFilter),
    ]);
    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const last = items[items.length - 1];
    return {
        items: items,
        pagination: {
            nextCursor: hasMore && last ? encodeCursor(last.createdAt, last._id) : null,
            hasMore,
            totalCount,
        },
    };
}
//# sourceMappingURL=pagination.js.map