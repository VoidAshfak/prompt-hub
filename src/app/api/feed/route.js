import { isValidObjectId, Types } from "mongoose";
import Prompt from "@/models/prompt.model";
import { connectToDB } from "@/utils/db";
import { withCreator } from "@/utils/creator";
import { buildFallbackFilter, buildSearchStage, normalizeQuery } from "@/utils/search";
import { PUBLIC_FILTER } from "@/utils/visibility";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

// GET /api/feed?q=&cursor=&limit= -> { items, nextCursor }
// The home feed: public prompts and collections in one list. Each item has
// `type: "prompt" | "collection"`.
//   no q:   most starred first, newest first among equals
//   with q: most relevant first (Atlas Search on both collections, same scoring:
//           relevance x (1 + ln(1 + stars)), so the scores compare)
// One aggregation: the prompts branch and a $unionWith collections branch each take
// their next `limit + 1` items after the cursor, then the merge keeps the best `limit`.
// Cursor: "<rank>_<_id>" of the last item, rank = starCount (browse) or score (search).
// _ids are unique across both collections, so ties break the same way in both branches.
export const GET = async (req) => {
    const { searchParams } = new URL(req.url);
    const q = normalizeQuery(searchParams.get("q"));
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit"), 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
    const cursor = parseCursor(searchParams.get("cursor"));
    if (cursor === null) return new Response("Invalid cursor", { status: 400 });

    try {
        await connectToDB();
        const page = q ? await search(q, cursor, limit) : await browse(cursor, limit);
        return Response.json(page);
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch the feed", { status: 500 });
    }
};

// "<rank>_<id>" -> { rank, id } | undefined (no cursor) | null (invalid)
const parseCursor = (cursor) => {
    if (!cursor) return undefined;
    const at = cursor.lastIndexOf("_");
    const rank = Number(cursor.slice(0, at));
    const id = cursor.slice(at + 1);
    if (at < 1 || !Number.isFinite(rank) || rank < 0 || !isValidObjectId(id)) return null;
    return { rank, id: new Types.ObjectId(id) };
};

// items after the cursor in (rank desc, _id desc) order
const afterCursor = (field, cursor) =>
    cursor ? [{ $match: { $or: [{ [field]: { $lt: cursor.rank } }, { [field]: cursor.rank, _id: { $lt: cursor.id } }] } }] : [];

// one branch: the next limit + 1 items of a collection, ranked by `field`.
// `type` is added last so match + sort + limit stay index-friendly.
const branch = (stages, field, cursor, limit, type) => [
    ...stages,
    ...afterCursor(field, cursor),
    { $sort: { [field]: -1, _id: -1 } },
    { $limit: limit + 1 },
    { $addFields: { type } },
];

const merge = async (promptStages, collectionStages, field, cursor, limit) => {
    const docs = await Prompt.aggregate([
        ...branch(promptStages, field, cursor, limit, "prompt"),
        { $unionWith: { coll: "collections", pipeline: branch(collectionStages, field, cursor, limit, "collection") } },
        { $sort: { [field]: -1, _id: -1 } },
        { $limit: limit + 1 }, // one extra to know whether another page exists
        ...withCreator,
    ]);
    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const last = items.at(-1);
    const nextCursor = hasMore ? `${last[field] ?? 0}_${last._id}` : null;
    if (field === "score") for (const item of items) delete item.score;
    return { items, nextCursor };
};

// no query: by stars, each branch walks its { starCount: -1, _id: -1 } index
const browse = (cursor, limit) =>
    merge([{ $match: PUBLIC_FILTER }], [{ $match: PUBLIC_FILTER }], "starCount", cursor, limit);

const withScore = { $addFields: { score: { $meta: "searchScore" } } };

const search = async (q, cursor, limit) => {
    try {
        return await merge(
            // $search already drops private items; the $match keeps them out even if an
            // index predates the `visibility` field
            [buildSearchStage(q, null, "prompts"), withScore, { $match: PUBLIC_FILTER }],
            [buildSearchStage(q, null, "collections"), withScore, { $match: PUBLIC_FILTER }],
            "score", cursor, limit
        );
    } catch (error) {
        // $search only exists on Atlas. Anywhere else, fall back to a (slow) regex scan,
        // newest first (every item ranks 0, so _id orders them).
        if (!isSearchUnavailable(error)) throw error;
        console.warn("Atlas Search unavailable, using regex fallback:", error.message);
        const zero = { $addFields: { score: 0 } };
        return merge(
            [{ $match: buildFallbackFilter(q, "prompts") }, zero],
            [{ $match: buildFallbackFilter(q, "collections") }, zero],
            "score", cursor, limit
        );
    }
};

const isSearchUnavailable = (error) =>
    error?.codeName === "SearchNotEnabled" ||
    error?.code === 31082 || // SearchNotEnabled
    error?.code === 40324 || // Unrecognized pipeline stage name: '$search'
    /\$search|search index/i.test(error?.message ?? "");
