// One-time setup for Atlas Search. Safe to re-run.
//
//   npm run search:setup
//
// 1. Copies each creator's username onto their prompts (`creatorUsername`).
// 2. Removes the unused `searchWords` field/index from an earlier approach, if present.
// 3. Creates or updates the Atlas Search index "prompts_search".
//    Some free/shared tiers (M0/M2/M5) don't allow creating search indexes from code;
//    the script then prints the JSON to paste into the Atlas UI.
//
// Reads DB_CONNECTION_STRING from .env.local (via `node --env-file`).

import mongoose from "mongoose";
import { SEARCH_INDEX_NAME, SEARCH_INDEX_DEFINITION } from "../src/utils/search.js";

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

// 3. Atlas Search index
try {
    const existing = await prompts.listSearchIndexes(SEARCH_INDEX_NAME).toArray();
    if (existing.length) {
        await prompts.updateSearchIndex(SEARCH_INDEX_NAME, SEARCH_INDEX_DEFINITION);
        console.log(`Updated Atlas Search index "${SEARCH_INDEX_NAME}". Atlas rebuilds it in the background.`);
    } else {
        await prompts.createSearchIndex({ name: SEARCH_INDEX_NAME, definition: SEARCH_INDEX_DEFINITION });
        console.log(`Created Atlas Search index "${SEARCH_INDEX_NAME}". It takes a minute or two to build.`);
    }
} catch (error) {
    console.warn(`\nCould not manage the search index from code (${error.message}).`);
    console.warn("Create it in the Atlas UI instead:");
    console.warn("  Atlas > your cluster > Search & Vector Search > Create Search Index > JSON Editor");
    console.warn(`  Database: prompthub   Collection: prompts   Index name: ${SEARCH_INDEX_NAME}`);
    console.warn("  Definition:\n");
    console.warn(JSON.stringify(SEARCH_INDEX_DEFINITION, null, 2));
}

await mongoose.disconnect();
