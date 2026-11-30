import { isValidObjectId, Types } from "mongoose";
import Collection from "@/models/collection.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { withCreator } from "@/utils/creator";
import { PUBLIC_FILTER, normalizeVisibility } from "@/utils/visibility";
import { parseCollectionInput } from "@/utils/collectionInput";
import { MAX_TAG_LENGTH, toTagKey } from "@/utils/tags";

const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 24;

// Cursor "<starCount>_<_id>" of the last item -> match for the items after it, or null if invalid
const afterCursor = (cursor) => {
    if (!cursor) return {};
    const [count, id] = cursor.split("_");
    const stars = Number(count);
    if (!Number.isInteger(stars) || stars < 0 || !isValidObjectId(id)) return null;
    const lastId = new Types.ObjectId(id);
    return { $or: [{ starCount: { $lt: stars } }, { starCount: stars, _id: { $lt: lastId } }] };
};

// GET /api/collections?tag=&cursor=&limit= -> { items, nextCursor }
// Public collections, most starred first, newest first among equals (keyset on the
// { starCount: -1, _id: -1 } index). `tag` is a tag key ("#" and case ignored).
// Items include all their cards, so the viewer opens without another request.
export const GET = async (req) => {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit"), 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
    const after = afterCursor(searchParams.get("cursor"));
    if (!after) return new Response("Invalid cursor", { status: 400 });
    const tag = toTagKey(searchParams.get("tag")).slice(0, MAX_TAG_LENGTH);

    try {
        await connectToDB();

        const docs = await Collection.aggregate([
            { $match: { $and: [PUBLIC_FILTER, after, tag ? { tagKeys: tag } : {}] } },
            { $sort: { starCount: -1, _id: -1 } },
            { $limit: limit + 1 },
            ...withCreator,
        ]);

        const hasMore = docs.length > limit;
        const items = hasMore ? docs.slice(0, limit) : docs;
        const last = items.at(-1);
        return Response.json({ items, nextCursor: hasMore ? `${last.starCount ?? 0}_${last._id}` : null });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch collections", { status: 500 });
    }
};

// POST /api/collections { title, description, kind, tag, visibility, cards: [{ title, prompt }] }
export const POST = async (req) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

    try {
        const body = await req.json();
        const { value, error } = parseCollectionInput(body);
        if (error) return new Response(error, { status: 400 });

        await connectToDB();

        // creator always comes from the session, never from the request body
        const collection = await Collection.create({
            ...value,
            visibility: normalizeVisibility(body.visibility),
            creator: session.user.id,
        });

        return Response.json(collection, { status: 201 });
    } catch (error) {
        console.error(error);
        return new Response("Failed to create the collection", { status: 500 });
    }
};
