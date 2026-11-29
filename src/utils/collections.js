// Server helpers shared by the Star and SavedPrompt collections
// (one document per user + prompt). Used by the /api/stars, /api/saved
// and /api/users/[id]/stars route handlers.

import { isValidObjectId, Types } from "mongoose";
import Prompt from "@/models/prompt.model";
import { canView } from "@/utils/visibility";
import { MAX_TAG_LENGTH, formatTag, toTagKey } from "@/utils/tags";

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 50;
const MAX_TAGS = 30;

const json = (data, status = 200) => Response.json(data, { status });

// prompts the viewer may see: public ones + the viewer's own private ones
const visibleMatch = (viewerId) => ({
    $or: [
        { visibility: { $ne: "private" } },
        ...(viewerId ? [{ creator: new Types.ObjectId(viewerId) }] : []),
    ],
});

const joinPrompt = (viewerId, extraMatch = {}) => ({
    $lookup: {
        from: "prompts",
        localField: "prompt",
        foreignField: "_id",
        as: "prompt",
        pipeline: [
            { $match: { $and: [visibleMatch(viewerId), extraMatch] } },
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
        ],
    },
});

// GET list: ?tag=<key>&cursor=&limit= -> { items: Prompt[], nextCursor }
// Newest first. Prompts that were deleted, are hidden from the viewer, or don't
// carry the tag are skipped before the limit, so pages are full.
export const listPrompts = async (Model, { ownerId, viewerId, searchParams }) => {
    const cursor = searchParams.get("cursor") || null;
    if (cursor && !isValidObjectId(cursor)) return new Response("Invalid cursor", { status: 400 });
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit"), 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
    const tag = toTagKey(searchParams.get("tag")).slice(0, MAX_TAG_LENGTH);

    const docs = await Model.aggregate([
        {
            $match: {
                user: new Types.ObjectId(ownerId),
                ...(cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {}),
            },
        },
        { $sort: { _id: -1 } },
        joinPrompt(viewerId, tag ? { tagKeys: tag } : {}),
        { $match: { "prompt.0": { $exists: true } } },
        { $limit: limit + 1 }, // one extra to know whether another page exists
        { $project: { prompt: { $first: "$prompt" } } },
    ]);

    const hasMore = docs.length > limit;
    const page = hasMore ? docs.slice(0, limit) : docs;
    return json({ items: page.map((d) => d.prompt), nextCursor: hasMore ? String(page.at(-1)._id) : null });
};

// GET tags: -> [{ tag: "#job", count: 3 }] across the user's list, most common first
export const listTags = async (Model, { ownerId, viewerId }) => {
    const tags = await Model.aggregate([
        { $match: { user: new Types.ObjectId(ownerId) } },
        {
            $lookup: {
                from: "prompts",
                localField: "prompt",
                foreignField: "_id",
                as: "prompt",
                pipeline: [{ $match: visibleMatch(viewerId) }, { $project: { _id: 0, tagKeys: 1 } }],
            },
        },
        { $unwind: "$prompt" },
        { $unwind: "$prompt.tagKeys" },
        { $group: { _id: "$prompt.tagKeys", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: MAX_TAGS },
    ]);
    return json(tags.map(({ _id, count }) => ({ tag: formatTag(_id), count })));
};

// GET ids: -> ["<promptId>", ...] the user has in this collection (from the index alone)
export const listIds = async (Model, userId) => {
    const docs = await Model.find({ user: userId }, { _id: 0, prompt: 1 }).lean();
    return Response.json(docs.map((d) => String(d.prompt)), {
        headers: { "Cache-Control": "private, no-store" },
    });
};

// PUT/DELETE one: idempotent add/remove. `onChange(promptId, +1 | -1)` runs only
// when something actually changed (used to keep Prompt.starCount in step).
export const setMembership = async (Model, { userId, promptId, on, onChange }) => {
    if (!isValidObjectId(promptId)) return new Response("Prompt not found", { status: 404 });

    if (on) {
        const prompt = await Prompt.findById(promptId, { creator: 1, visibility: 1 }).lean();
        if (!prompt || !canView(prompt, userId)) return new Response("Prompt not found", { status: 404 });

        try {
            const res = await Model.updateOne(
                { user: userId, prompt: promptId },
                { $setOnInsert: { user: userId, prompt: promptId } },
                { upsert: true }
            );
            if (res.upsertedCount) await onChange?.(promptId, 1);
        } catch (error) {
            // two adds racing: the unique index already holds it, nothing changed
            if (error?.code !== 11000) throw error;
        }
    } else {
        const res = await Model.deleteOne({ user: userId, prompt: promptId });
        if (res.deletedCount) await onChange?.(promptId, -1);
    }
    return null;
};

export const updateStarCount = (promptId, delta) =>
    Prompt.updateOne(
        { _id: promptId, ...(delta < 0 ? { starCount: { $gt: 0 } } : {}) },
        { $inc: { starCount: delta } }
    );
