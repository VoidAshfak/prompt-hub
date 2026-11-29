import { isValidObjectId, Types } from "mongoose";
import Prompt from "@/models/prompt.model";
import { connectToDB } from "@/utils/db";
import { buildSearchStage, buildFallbackFilter, normalizeQuery } from "@/utils/search";

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 50;

// Join the creator inside the same query (one DB round trip instead of populate()'s two).
const withCreator = [
    {
        $lookup: {
            from: "users",
            localField: "creator",
            foreignField: "_id",
            as: "creator",
            pipeline: [{ $project: { username: 1, email: 1, image: 1 } }],
        },
    },
    { $unwind: { path: "$creator", preserveNullAndEmptyArrays: true } },
];

// GET /api/prompt?q=<search>&cursor=<from previous page>&limit=<n>
// -> { items: Prompt[], nextCursor: string | null }
// Without q: newest first. With q: most relevant first (Atlas Search).
// Pass nextCursor back as `cursor` for the next page; it is opaque to the client.
export const GET = async (req) => {
    const { searchParams } = new URL(req.url);
    const q = normalizeQuery(searchParams.get("q"));
    const cursor = searchParams.get("cursor") || null;
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit"), 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);

    try {
        await connectToDB();

        const page = q
            ? await searchPrompts(q, cursor, limit)
            : await latestPrompts(cursor, limit);

        if (!page) return new Response("Invalid cursor", { status: 400 });
        return Response.json(page, { status: 200 });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch prompts", { status: 500 })
    }
}

// Keyset pagination on _id: uses the _id index, so every page costs the same.
const pageByIdDesc = async (filter, cursor, limit) => {
    if (cursor && !isValidObjectId(cursor)) return null;

    const match = cursor ? { $and: [filter, { _id: { $lt: new Types.ObjectId(cursor) } }] } : filter;
    const docs = await Prompt.aggregate([
        { $match: match },
        { $sort: { _id: -1 } },
        { $limit: limit + 1 }, // one extra to know whether another page exists
        ...withCreator,
    ]);

    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    return { items, nextCursor: hasMore ? String(items.at(-1)._id) : null };
};

const latestPrompts = (cursor, limit) => pageByIdDesc({}, cursor, limit);

const searchPrompts = async (q, cursor, limit) => {
    try {
        return await atlasSearch(q, cursor, limit);
    } catch (error) {
        // tampered/expired pagination token -> 400, not 500
        if (/searchAfter/i.test(error?.message ?? "")) return null;
        // $search only exists on Atlas. Anywhere else, fall back to a (slow) regex scan.
        if (!isSearchUnavailable(error)) throw error;
        console.warn("Atlas Search unavailable, using regex fallback:", error.message);
        return pageByIdDesc(buildFallbackFilter(q), cursor, limit);
    }
};

const atlasSearch = async (q, cursor, limit) => {
    const docs = await Prompt.aggregate([
        buildSearchStage(q, cursor),
        { $limit: limit + 1 },
        { $addFields: { searchToken: { $meta: "searchSequenceToken" } } },
        ...withCreator,
    ]);

    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const nextCursor = hasMore ? items.at(-1).searchToken : null;
    for (const item of items) delete item.searchToken;

    return { items, nextCursor };
};

const isSearchUnavailable = (error) =>
    error?.codeName === "SearchNotEnabled" ||
    error?.code === 31082 || // SearchNotEnabled
    error?.code === 40324 || // Unrecognized pipeline stage name: '$search'
    /\$search|search index/i.test(error?.message ?? "");
