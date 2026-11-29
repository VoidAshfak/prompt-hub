import Prompt from "@/models/prompt.model";
import { connectToDB } from "@/utils/db";
import { escapeRegex } from "@/utils/search";
import { PUBLIC_FILTER } from "@/utils/visibility";
import { MAX_TAG_LENGTH, MAX_TAG_SUGGESTIONS, formatTag, toTagKey } from "@/utils/tags";

// GET /api/tags?q=web -> [{ tag: "#webdev", count: 12 }, ...]
// Tags starting with q, by how many public prompts use them. Without q: the most used tags.
export const GET = async (req) => {
    const { searchParams } = new URL(req.url);
    const key = toTagKey(searchParams.get("q")).slice(0, MAX_TAG_LENGTH);
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit"), 10) || MAX_TAG_SUGGESTIONS, 1), 20);

    // anchored, case-sensitive regex on lowercase keys -> index range scan on { tagKeys: 1 }
    const prefix = key ? { tagKeys: { $regex: `^${escapeRegex(key)}` } } : null;

    try {
        await connectToDB();

        const tags = await Prompt.aggregate([
            { $match: { ...(prefix ?? { "tagKeys.0": { $exists: true } }), ...PUBLIC_FILTER } },
            { $project: { _id: 0, tagKeys: 1 } },
            { $unwind: "$tagKeys" },
            // a prompt matched on one tag; keep only its tags that match too
            ...(prefix ? [{ $match: prefix }] : []),
            { $group: { _id: "$tagKeys", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $limit: limit },
        ]);

        return new Response(
            JSON.stringify(tags.map(({ _id, count }) => ({ tag: formatTag(_id), count }))),
            {
                status: 200,
                headers: {
                    "Content-Type": "application/json",
                    // shared caches may reuse a result briefly; browsers always revalidate
                    "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
                },
            }
        );
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch tags", { status: 500 });
    }
}
