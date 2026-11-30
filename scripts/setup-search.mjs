// One-time setup for Atlas Search. Safe to re-run.
//
//   npm run search:setup
//
// 1. Copies each creator's username onto their prompts (`creatorUsername`).
// 2. Removes the unused `searchWords` field/index from an earlier approach, if present,
//    and backfills the normalized `tagKeys` used for tag suggestions.
//    Recounts `starCount` from the stars collection (feed ranking) and moves
//    the old `favorites` collection into `savedprompts`.
// 3. Creates or updates the Atlas Search indexes "prompts_search" (prompts) and
//    "collections_search" (collections). The home feed searches both.
//    Some free/shared tiers (M0/M2/M5) don't allow creating search indexes from code;
//    the script then prints the JSON to paste into the Atlas UI.
//
// Reads DB_CONNECTION_STRING from .env.local (via `node --env-file`).

import mongoose from "mongoose";
import {
    SEARCH_INDEX_NAME,
    SEARCH_INDEX_DEFINITION,
    COLLECTION_SEARCH_INDEX_NAME,
    COLLECTION_SEARCH_INDEX_DEFINITION,
} from "../src/utils/search.js";
import { parseTagKeys } from "../src/utils/tags.js";

const uri = process.env.DB_CONNECTION_STRING;
if (!uri) {
    console.error("DB_CONNECTION_STRING is not set. Run: npm run search:setup");
    process.exit(1);
}

await mongoose.connect(uri, { dbName: "prompthub" });
const db = mongoose.connection.db;
const prompts = db.collection("prompts");
const users = db.collection("users");

// 1. backfill creatorUsername
const userList = await users.find({}, { projection: { username: 1 } }).toArray();
let updated = 0;
for (let i = 0; i < userList.length; i += 500) {
    const ops = userList.slice(i, i + 500).map((u) => ({
        updateMany: {
            filter: { creator: u._id, creatorUsername: { $ne: u.username } },
            update: { $set: { creatorUsername: u.username } },
        },
    }));
    if (ops.length) updated += (await prompts.bulkWrite(ops, { ordered: false })).modifiedCount;
}
console.log(`creatorUsername set on ${updated} prompt(s).`);

// 2. clean up the earlier searchWords approach
const indexes = await prompts.indexes();
for (const index of indexes) {
    if (index.key?.searchWords !== undefined) {
        await prompts.dropIndex(index.name);
        console.log(`Dropped old index ${index.name}.`);
    }
}
const unset = await prompts.updateMany({ searchWords: { $exists: true } }, { $unset: { searchWords: "" } });
if (unset.modifiedCount) console.log(`Removed searchWords from ${unset.modifiedCount} prompt(s).`);

await prompts.createIndex({ creator: 1, _id: -1 });

// backfill tagKeys ("#Job, #AI" -> ["job", "ai"]) with the same parser the app uses
const sameKeys = (a = [], b = []) => a.length === b.length && a.every((k, i) => k === b[i]);
let tagOps = [];
let tagged = 0;
const flushTags = async () => {
    if (tagOps.length) tagged += (await prompts.bulkWrite(tagOps, { ordered: false })).modifiedCount;
    tagOps = [];
};
for await (const doc of prompts.find({}, { projection: { tag: 1, tagKeys: 1 } })) {
    const tagKeys = parseTagKeys(doc.tag);
    if (sameKeys(doc.tagKeys, tagKeys)) continue;
    tagOps.push({ updateOne: { filter: { _id: doc._id }, update: { $set: { tagKeys } } } });
    if (tagOps.length === 500) await flushTags();
}
await flushTags();
console.log(`tagKeys set on ${tagged} prompt(s).`);
await prompts.createIndex({ tagKeys: 1 });

// clean up the earlier single-tag tagKey field/index, if present
if (indexes.some((index) => index.name === "tagKey_1")) {
    await prompts.dropIndex("tagKey_1");
    console.log("Dropped old index tagKey_1.");
}
const unsetTagKey = await prompts.updateMany({ tagKey: { $exists: true } }, { $unset: { tagKey: "" } });
if (unsetTagKey.modifiedCount) console.log(`Removed tagKey from ${unsetTagKey.modifiedCount} prompt(s).`);

// starCount: recount from the stars collection, so it is exact and never missing
const starCounts = await db.collection("stars").aggregate([
    { $group: { _id: "$prompt", count: { $sum: 1 } } },
]).toArray();
const counted = new Map(starCounts.map((s) => [String(s._id), s.count]));
let recounted = 0;
let starOps = [];
for await (const doc of prompts.find({}, { projection: { starCount: 1 } })) {
    const count = counted.get(String(doc._id)) ?? 0;
    if (doc.starCount === count) continue;
    starOps.push({ updateOne: { filter: { _id: doc._id }, update: { $set: { starCount: count } } } });
    if (starOps.length === 500) {
        recounted += (await prompts.bulkWrite(starOps, { ordered: false })).modifiedCount;
        starOps = [];
    }
}
if (starOps.length) recounted += (await prompts.bulkWrite(starOps, { ordered: false })).modifiedCount;
console.log(`starCount set on ${recounted} prompt(s).`);
await prompts.createIndex({ starCount: -1, _id: -1 });

// "favorites" was renamed to "saved": copy any old favourites over, then drop the old collection
const collections = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
if (collections.includes("favorites")) {
    const old = await db.collection("favorites").find({}).toArray();
    if (old.length) {
        await db.collection("savedprompts").bulkWrite(
            old.map(({ user, prompt, createdAt }) => ({
                updateOne: {
                    filter: { user, prompt },
                    update: { $setOnInsert: { user, prompt, createdAt: createdAt ?? new Date() } },
                    upsert: true,
                },
            })),
            { ordered: false }
        );
    }
    await db.collection("favorites").drop();
    console.log(`Moved ${old.length} favourite(s) to savedprompts and dropped "favorites".`);
}
for (const name of ["stars", "savedprompts"]) {
    const collection = db.collection(name);
    await collection.createIndex({ user: 1, prompt: 1 }, { unique: true });
    await collection.createIndex({ user: 1, _id: -1 });
    await collection.createIndex({ prompt: 1 });
}

// Collections (flashcard decks): starCount recounted from collectionstars (also fills it
// in on collections created before stars existed), plus the indexes the API uses
const deckCollection = db.collection("collections");
const deckStars = new Map(
    (await db.collection("collectionstars").aggregate([{ $group: { _id: "$collection", count: { $sum: 1 } } }]).toArray())
        .map((s) => [String(s._id), s.count])
);
const deckOps = [];
for await (const doc of deckCollection.find({}, { projection: { starCount: 1 } })) {
    const count = deckStars.get(String(doc._id)) ?? 0;
    if (doc.starCount !== count) deckOps.push({ updateOne: { filter: { _id: doc._id }, update: { $set: { starCount: count } } } });
}
if (deckOps.length) await deckCollection.bulkWrite(deckOps, { ordered: false });
console.log(`starCount set on ${deckOps.length} collection(s).`);
await deckCollection.createIndex({ creator: 1, _id: -1 });
await deckCollection.createIndex({ starCount: -1, _id: -1 });
await deckCollection.createIndex({ tagKeys: 1 });
for (const name of ["collectionstars", "savedcollections"]) {
    const collection = db.collection(name);
    await collection.createIndex({ user: 1, collection: 1 }, { unique: true });
    await collection.createIndex({ user: 1, _id: -1 });
    await collection.createIndex({ collection: 1 });
}

// 3. Atlas Search indexes
const ensureSearchIndex = async (collection, name, definition) => {
    try {
        const existing = await collection.listSearchIndexes(name).toArray();
        if (existing.length) {
            await collection.updateSearchIndex(name, definition);
            console.log(`Updated Atlas Search index "${name}". Atlas rebuilds it in the background.`);
        } else {
            await collection.createSearchIndex({ name, definition });
            console.log(`Created Atlas Search index "${name}". It takes a minute or two to build.`);
        }
    } catch (error) {
        console.warn(`\nCould not manage the search index "${name}" from code (${error.message}).`);
        console.warn("Create it in the Atlas UI instead:");
        console.warn("  Atlas > your cluster > Search & Vector Search > Create Search Index > JSON Editor");
        console.warn(`  Database: prompthub   Collection: ${collection.collectionName}   Index name: ${name}`);
        console.warn("  Definition:\n");
        console.warn(JSON.stringify(definition, null, 2));
    }
};
await ensureSearchIndex(prompts, SEARCH_INDEX_NAME, SEARCH_INDEX_DEFINITION);
await ensureSearchIndex(deckCollection, COLLECTION_SEARCH_INDEX_NAME, COLLECTION_SEARCH_INDEX_DEFINITION);

await mongoose.disconnect();
