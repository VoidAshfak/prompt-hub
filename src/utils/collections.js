// Server helpers for "a user's list of items": stars and saves of prompts (Star,
// SavedPrompt) and of collections (CollectionStar, SavedCollection), one document per
// user + item. Each helper takes a `target` (PROMPTS by default) naming the item type.

import { isValidObjectId, Types } from "mongoose";
import Prompt from "@/models/prompt.model";
import Collection from "@/models/collection.model";
import { canView } from "@/utils/visibility";
import { MAX_TAG_LENGTH, formatTag, toTagKey } from "@/utils/tags";

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 50;
const MAX_TAGS = 30;

const json = (data, status = 200) => Response.json(data, { status });

// field: the item reference in the user-list docs; from: the items' Mongo collection
export const PROMPTS = { field: "prompt", from: "prompts", Model: Prompt, noun: "Prompt" };
export const COLLECTIONS = { field: "collection", from: "collections", Model: Collection, noun: "Collection" };

// items the viewer may see: public ones + the viewer's own private ones
const visibleMatch = (viewerId) => ({
    $or: [
        { visibility: { $ne: "private" } },
        ...(viewerId ? [{ creator: new Types.ObjectId(viewerId) }] : []),
    ],
});

const joinItem = (target, viewerId, extraMatch = {}) => ({
    $lookup: {
        from: target.from,
        localField: target.field,
        foreignField: "_id",
        as: target.field,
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

// GET list: ?tag=<key>&cursor=&limit= -> { items, nextCursor }
// Newest first. Items that were deleted, are hidden from the viewer, or don't
// carry the tag are skipped before the limit, so pages are full.
export const listItems = async (Model, { ownerId, viewerId, searchParams, target = PROMPTS }) => {
    const { field } = target;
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
        joinItem(target, viewerId, tag ? { tagKeys: tag } : {}),
        { $match: { [`${field}.0`]: { $exists: true } } },
        { $limit: limit + 1 }, // one extra to know whether another page exists
        { $project: { [field]: { $first: `$${field}` } } },
    ]);

    const hasMore = docs.length > limit;
    const page = hasMore ? docs.slice(0, limit) : docs;
    return json({ items: page.map((d) => d[field]), nextCursor: hasMore ? String(page.at(-1)._id) : null });
};

export const listPrompts = listItems;

// GET tags: -> [{ tag: "#job", count: 3 }] across the user's list, most common first
export const listTags = async (Model, { ownerId, viewerId, target = PROMPTS }) => {
    const { field } = target;
    const tags = await Model.aggregate([
        { $match: { user: new Types.ObjectId(ownerId) } },
        {
            $lookup: {
                from: target.from,
                localField: field,
                foreignField: "_id",
                as: field,
                pipeline: [{ $match: visibleMatch(viewerId) }, { $project: { _id: 0, tagKeys: 1 } }],
            },
        },
        { $unwind: `$${field}` },
        { $unwind: `$${field}.tagKeys` },
        { $group: { _id: `$${field}.tagKeys`, count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: MAX_TAGS },
    ]);
    return json(tags.map(({ _id, count }) => ({ tag: formatTag(_id), count })));
};

// GET ids: -> ["<itemId>", ...] the user has in this list (from the index alone)
export const listIds = async (Model, userId, target = PROMPTS) => {
    const { field } = target;
    const docs = await Model.find({ user: userId }, { _id: 0, [field]: 1 }).lean();
    return Response.json(docs.map((d) => String(d[field])), {
        headers: { "Cache-Control": "private, no-store" },
    });
};

// PUT/DELETE one: idempotent add/remove. `onChange(itemId, +1 | -1)` runs only
// when something actually changed (used to keep starCount in step).
// `promptId` is the item's id (a collection's id when target is COLLECTIONS).
export const setMembership = async (Model, { userId, promptId, on, onChange, target = PROMPTS }) => {
    const { field } = target;
    const notFound = () => new Response(`${target.noun} not found`, { status: 404 });
    if (!isValidObjectId(promptId)) return notFound();

    if (on) {
        const item = await target.Model.findById(promptId, { creator: 1, visibility: 1 }).lean();
        if (!item || !canView(item, userId)) return notFound();

        try {
            const res = await Model.updateOne(
                { user: userId, [field]: promptId },
                { $setOnInsert: { user: userId, [field]: promptId } },
                { upsert: true }
            );
            if (res.upsertedCount) await onChange?.(promptId, 1);
        } catch (error) {
            // two adds racing: the unique index already holds it, nothing changed
            if (error?.code !== 11000) throw error;
        }
    } else {
        const res = await Model.deleteOne({ user: userId, [field]: promptId });
        if (res.deletedCount) await onChange?.(promptId, -1);
    }
    return null;
};

export const updateStarCount = (promptId, delta, Model = Prompt) =>
    Model.updateOne(
        { _id: promptId, ...(delta < 0 ? { starCount: { $gt: 0 } } : {}) },
        { $inc: { starCount: delta } }
    );

export const updateCollectionStarCount = (collectionId, delta) => updateStarCount(collectionId, delta, Collection);
