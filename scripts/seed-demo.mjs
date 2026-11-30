// Seeds realistic demo data: users, prompts, stars and saves. Safe to re-run.
//
//   npm run seed:demo              replace the demo data (removes old demo data first)
//   npm run seed:demo -- --reset   only remove the demo data
//   npm run seed:demo -- --collections   only replace the demo collections and their
//                                  stars/saves (keeps everything else, including real users'
//                                  stars on demo prompts; their stars on demo collections go)
//
// Every document it creates has `demo: true`; nothing else is touched, except that
// real users' stars/saves on demo prompts go away with those prompts. Output is
// deterministic (seeded random), dates spread over the last 6 months.
//
// Reads DB_CONNECTION_STRING from .env.local (via `node --env-file`).

import mongoose from "mongoose";
import { DEMO_USERS, DEMO_PROMPTS, TEMPLATES } from "./demo-data.mjs";
import { DEMO_COLLECTIONS } from "./demo-collections.mjs";
import { cleanTagText, parseTagKeys } from "../src/utils/tags.js";

const GENERATED_PROMPTS = 400;
const DAY = 24 * 60 * 60 * 1000;
const HISTORY_DAYS = 180;
const PRIVATE_SHARE = 0.08;

const uri = process.env.DB_CONNECTION_STRING;
if (!uri) {
    console.error("DB_CONNECTION_STRING is not set. Run: npm run seed:demo");
    process.exit(1);
}
const resetOnly = process.argv.includes("--reset");
const collectionsOnly = process.argv.includes("--collections");

// --- deterministic random -------------------------------------------------------
let seed = 20261130;
const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const randInt = (min, max) => min + Math.floor(random() * (max - min + 1));
const pick = (list) => list[Math.floor(random() * list.length)];
const hex = (n) => Array.from({ length: n }, () => Math.floor(random() * 16).toString(16)).join("");

// ObjectId whose timestamp matches the document's date, so _id order = time order
const idAt = (date) =>
    new mongoose.Types.ObjectId(Math.floor(date.getTime() / 1000).toString(16).padStart(8, "0") + hex(16));

const between = (from, to) => new Date(from.getTime() + random() * (to.getTime() - from.getTime()));

// weighted sample without replacement
const sample = (items, weight, count) => {
    const pool = items.map((item) => ({ item, w: weight(item) })).filter((x) => x.w > 0);
    const chosen = [];
    while (chosen.length < count && pool.length) {
        let r = random() * pool.reduce((sum, x) => sum + x.w, 0);
        const i = pool.findIndex((x) => (r -= x.w) <= 0);
        chosen.push(pool.splice(i === -1 ? pool.length - 1 : i, 1)[0].item);
    }
    return chosen;
};

// --- reset ----------------------------------------------------------------------
const removeDemo = async (db) => {
    const prompts = db.collection("prompts");
    const demoUserIds = (await db.collection("users").find({ demo: true }, { projection: { _id: 1 } }).toArray()).map((u) => u._id);
    const demoPromptIds = (await prompts.find({ demo: true }, { projection: { _id: 1 } }).toArray()).map((p) => p._id);

    // stars by demo users on real prompts (none by default) -> recount those prompts after
    const touched = await db.collection("stars").distinct("prompt", { user: { $in: demoUserIds }, prompt: { $nin: demoPromptIds } });

    const filter = { $or: [{ demo: true }, { user: { $in: demoUserIds } }, { prompt: { $in: demoPromptIds } }] };
    const stars = await db.collection("stars").deleteMany(filter);
    const saved = await db.collection("savedprompts").deleteMany(filter);
    const removedPrompts = await prompts.deleteMany({ $or: [{ demo: true }, { creator: { $in: demoUserIds } }] });
    const collections = await removeDemoCollections(db, demoUserIds);
    const users = await db.collection("users").deleteMany({ demo: true });

    for (const promptId of touched) {
        const count = await db.collection("stars").countDocuments({ prompt: promptId });
        await prompts.updateOne({ _id: promptId }, { $set: { starCount: count } });
    }

    console.log(
        `Removed demo data: ${users.deletedCount} users, ${removedPrompts.deletedCount} prompts, ` +
        `${stars.deletedCount} stars, ${saved.deletedCount} saves, ${collections} collections.`
    );
};

// demo collections + every star/save on them, and demo users' stars/saves of collections
const removeDemoCollections = async (db, demoUserIds) => {
    const collections = db.collection("collections");
    const filter = { $or: [{ demo: true }, { creator: { $in: demoUserIds } }] };
    const ids = (await collections.find(filter, { projection: { _id: 1 } }).toArray()).map((c) => c._id);

    // demo users' stars on real collections (none by default) -> recount those after
    const touched = await db.collection("collectionstars").distinct("collection", { user: { $in: demoUserIds }, collection: { $nin: ids } });
    const activity = { $or: [{ demo: true }, { user: { $in: demoUserIds } }, { collection: { $in: ids } }] };
    await db.collection("collectionstars").deleteMany(activity);
    await db.collection("savedcollections").deleteMany(activity);
    const result = await collections.deleteMany(filter);

    for (const id of touched) {
        const count = await db.collection("collectionstars").countDocuments({ collection: id });
        await collections.updateOne({ _id: id }, { $set: { starCount: count } });
    }
    return result.deletedCount;
};

// --- build ----------------------------------------------------------------------
const buildUsers = (now) =>
    DEMO_USERS.map((u) => {
        const joined = new Date(now.getTime() - randInt(HISTORY_DAYS + 5, HISTORY_DAYS + 60) * DAY);
        const [first, last] = u.name.toLowerCase().split(" ");
        return {
            ...u,
            doc: {
                _id: idAt(joined),
                email: `${first}.${last}@example.com`,
                username: u.name.replace(" ", "").toLowerCase(), // same rule as sign-in
                image: `https://api.dicebear.com/9.x/notionists/png?seed=${u.key}&size=128&backgroundColor=ffd5dc,ffdfbf,c0aede,d1d4f9,b6e3f4`,
                demo: true,
            },
        };
    });

const fill = (template) => template.text.replace(/\{(\w+)\}/g, (_, slot) => pick(template.slots[slot]));

const buildPrompts = (users, now) => {
    const byKey = Object.fromEntries(users.map((u) => [u.key, u]));
    const start = new Date(now.getTime() - HISTORY_DAYS * DAY);
    const drafts = [];

    for (const p of DEMO_PROMPTS) {
        drafts.push({ user: byKey[p.by], tag: p.tag, prompt: p.prompt, quality: p.q, handWritten: true });
    }

    // generated: each from a template family, authored by someone whose focus matches
    const seen = new Set(drafts.map((d) => d.prompt));
    let guard = 0;
    while (drafts.length < DEMO_PROMPTS.length + GENERATED_PROMPTS && guard++ < 20000) {
        const template = pick(TEMPLATES);
        const text = fill(template);
        if (seen.has(text)) continue;
        seen.add(text);
        const keys = template.tags.map((t) => t.slice(1));
        const experts = users.filter((u) => u.focus.some((f) => keys.includes(f)));
        drafts.push({
            user: experts.length && random() < 0.8 ? pick(experts) : pick(users),
            tag: template.tags.join(", "),
            prompt: text,
            quality: 1 + random() * 2.5,
            handWritten: false,
        });
    }

    return drafts.map((d) => {
        const createdAt = between(start, new Date(now.getTime() - 2 * 60 * 60 * 1000));
        const tag = cleanTagText(d.tag);
        return {
            quality: d.quality,
            doc: {
                _id: idAt(createdAt),
                creator: d.user.doc._id,
                creatorUsername: d.user.doc.username,
                prompt: d.prompt,
                tag,
                tagKeys: parseTagKeys(tag),
                // the best prompts stay public so the feed shows them
                visibility: d.quality < 4 && random() < PRIVATE_SHARE ? "private" : "public",
                starCount: 0,
                demo: true,
                createdAt,
                updatedAt: createdAt,
                __v: 0,
            },
        };
    });
};

// collections: hand-written decks, created over the last month
const buildCollections = (users, now) => {
    const byKey = Object.fromEntries(users.map((u) => [u.key, u]));
    return DEMO_COLLECTIONS.map((c) => {
        const createdAt = new Date(now.getTime() - randInt(1, 30) * DAY - randInt(0, 23) * 60 * 60 * 1000);
        const tag = cleanTagText(c.tag);
        const user = byKey[c.by];
        return { quality: 1.5 + random() * 3, doc: {
            _id: idAt(createdAt),
            creator: user.doc._id,
            creatorUsername: user.doc.username,
            title: c.title,
            description: c.description,
            kind: c.kind,
            tag,
            tagKeys: parseTagKeys(tag),
            visibility: "public",
            starCount: 0,
            cards: c.cards.map((card) => ({ _id: idAt(createdAt), title: card.title, prompt: card.prompt })),
            demo: true,
            createdAt,
            updatedAt: createdAt,
            __v: 0,
        } };
    });
};

// collections + who starred/saved them; sets starCount from the stars
const seedCollections = async (db, users, now) => {
    const collections = buildCollections(users, now);
    const stars = buildActivity(users, collections, now, { min: 1, max: 6, curve: 1.6 }, "collection");
    const saves = buildActivity(users, collections, now, { min: 0, max: 3, curve: 1.4 }, "collection");
    const counts = new Map();
    for (const s of stars) counts.set(String(s.collection), (counts.get(String(s.collection)) ?? 0) + 1);
    for (const c of collections) c.doc.starCount = counts.get(String(c.doc._id)) ?? 0;

    await db.collection("collections").insertMany(collections.map((c) => c.doc));
    if (stars.length) await db.collection("collectionstars").insertMany(stars, { ordered: false });
    if (saves.length) await db.collection("savedcollections").insertMany(saves, { ordered: false });
    return { collections: collections.length, stars: stars.length, saves: saves.length };
};

// stars and saves: every user picks items they can see, good ones far more often.
// `field`: "prompt" or "collection" (what the docs point at)
const buildActivity = (users, prompts, now, { min, max, curve }, field = "prompt") => {
    const docs = [];
    for (const user of users) {
        const visible = prompts.filter(
            (p) => p.doc.visibility === "public" || p.doc.creator.equals(user.doc._id)
        );
        const chosen = sample(
            visible,
            (p) => Math.pow(p.quality, curve) * (p.doc.creator.equals(user.doc._id) ? 0.15 : 1),
            randInt(min, max)
        );
        for (const p of chosen) {
            const createdAt = between(p.doc.createdAt, now);
            docs.push({ _id: idAt(createdAt), user: user.doc._id, [field]: p.doc._id, createdAt, demo: true });
        }
    }
    return docs;
};

// --- run ------------------------------------------------------------------------
await mongoose.connect(uri, { dbName: "prompthub" });
const db = mongoose.connection.db;

try {
    if (collectionsOnly) {
        // reuse the demo users already in the DB (same emails buildUsers makes)
        const emails = DEMO_USERS.map((u) => `${u.name.toLowerCase().replace(" ", ".")}@example.com`);
        const existing = await db.collection("users").find({ demo: true, email: { $in: emails } }).toArray();
        if (existing.length !== DEMO_USERS.length) {
            console.error("Demo users are missing. Run the full seed first: npm run seed:demo");
            process.exitCode = 1;
        } else {
            const users = DEMO_USERS.map((u, i) => ({ ...u, doc: existing.find((d) => d.email === emails[i]) }));
            const removed = await removeDemoCollections(db, users.map((u) => u.doc._id));
            const added = await seedCollections(db, users, new Date());
            console.log(
                `Replaced demo collections: removed ${removed}, added ${added.collections} ` +
                `(${added.stars} stars, ${added.saves} saves).`
            );
        }
    } else {
        await removeDemo(db);
    }

    if (!resetOnly && !collectionsOnly) {
        const now = new Date();
        const users = buildUsers(now);
        const prompts = buildPrompts(users, now);
        const stars = buildActivity(users, prompts, now, { min: 20, max: 70, curve: 2.6 });
        const saves = buildActivity(users, prompts, now, { min: 6, max: 24, curve: 1.8 });

        const counts = new Map();
        for (const s of stars) counts.set(String(s.prompt), (counts.get(String(s.prompt)) ?? 0) + 1);
        for (const p of prompts) p.doc.starCount = counts.get(String(p.doc._id)) ?? 0;

        await db.collection("users").insertMany(users.map((u) => u.doc));
        await db.collection("prompts").insertMany(prompts.map((p) => p.doc));
        await db.collection("stars").insertMany(stars, { ordered: false });
        await db.collection("savedprompts").insertMany(saves, { ordered: false });
        const collections = await seedCollections(db, users, now);

        const top = [...prompts].sort((a, b) => b.doc.starCount - a.doc.starCount).slice(0, 3);
        const privateCount = prompts.filter((p) => p.doc.visibility === "private").length;
        console.log(
            `Seeded ${users.length} users, ${prompts.length} prompts (${privateCount} private), ` +
            `${stars.length} stars, ${saves.length} saves, ${collections.collections} collections ` +
            `(${collections.stars} stars, ${collections.saves} saves).`
        );
        console.log("Most starred:");
        for (const p of top) console.log(`  ${p.doc.starCount}  ${p.doc.prompt.slice(0, 70)}...`);
        console.log("Atlas Search indexes the new prompts within a minute.");
    }
} finally {
    await mongoose.disconnect();
}
