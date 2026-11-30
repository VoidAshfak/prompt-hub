import { PUBLIC_FILTER } from "./visibility.js";

// Search over prompts and collections, backed by MongoDB Atlas Search.
//
// Two Atlas Search indexes (definitions below, created by `npm run search:setup`):
// "prompts_search" on prompts and "collections_search" on collections. Text fields are
// indexed both as full words and as edge n-grams, so results appear while typing
// ("linke" -> LinkedIn) and tolerate one typo ("linkdin" -> LinkedIn). Both use the
// same scoring, so /api/feed can merge their results by score.

export const SEARCH_INDEX_NAME = "prompts_search";
export const COLLECTION_SEARCH_INDEX_NAME = "collections_search";

const autocompleteField = {
    type: "autocomplete",
    analyzer: "lucene.standard",
    tokenization: "edgeGram",
    minGrams: 2,
    maxGrams: 15,
    foldDiacritics: true,
};

const searchableField = [{ type: "string", analyzer: "lucene.standard" }, autocompleteField];

export const SEARCH_INDEX_DEFINITION = {
    mappings: {
        dynamic: false,
        fields: {
            prompt: searchableField,
            tag: searchableField,
            creatorUsername: searchableField,
            // lets $search drop private prompts before scoring
            visibility: { type: "token" },
            // boosts the relevance score of starred prompts
            starCount: { type: "number" },
        },
    },
};

export const COLLECTION_SEARCH_INDEX_DEFINITION = {
    mappings: {
        dynamic: false,
        fields: {
            title: searchableField,
            description: searchableField,
            tag: searchableField,
            creatorUsername: searchableField,
            // the card texts: a match inside any card finds the collection
            cards: {
                type: "document",
                fields: { title: searchableField, prompt: searchableField },
            },
            visibility: { type: "token" },
            starCount: { type: "number" },
        },
    },
};

// [path, boost] per index: tag/title and username matches rank above body text
const PROMPT_PATHS = [["tag", 3], ["creatorUsername", 2], ["prompt", 1]];
const COLLECTION_PATHS = [["title", 3], ["tag", 3], ["creatorUsername", 2], ["description", 1], ["cards.title", 1], ["cards.prompt", 1]];

const MAX_QUERY_LENGTH = 200;

export const normalizeQuery = (q) => (q ?? "").trim().slice(0, MAX_QUERY_LENGTH);

// Relevance: tag/title and username matches rank above matches inside the body.
// The text score is then multiplied by 1 + ln(1 + stars): 0 stars x1, 10 stars x3.4,
// 100 stars x5.6. A popular item climbs, but a weak match can't beat a strong one.
// `target`: "prompts" or "collections" (which index and fields).
export const buildSearchStage = (query, searchAfter, target = "prompts") => {
    const paths = target === "collections" ? COLLECTION_PATHS : PROMPT_PATHS;
    return {
    $search: {
        index: target === "collections" ? COLLECTION_SEARCH_INDEX_NAME : SEARCH_INDEX_NAME,
        compound: {
            should: [
                // search-as-you-type on every word, in any order, 1 typo allowed
                ...paths.map(([path, boost]) => ({
                    autocomplete: {
                        query,
                        path,
                        tokenOrder: "any",
                        fuzzy: { maxEdits: 1, prefixLength: 1 },
                        score: { boost: { value: boost } },
                    },
                })),
                // whole-word matches score higher than partial ones
                {
                    text: {
                        query,
                        path: paths.map(([path]) => path),
                        score: { boost: { value: 2 } },
                    },
                },
            ],
            minimumShouldMatch: 1,
            mustNot: [{ equals: { path: "visibility", value: "private" } }],
            score: {
                function: {
                    multiply: [
                        { score: "relevance" },
                        { add: [{ constant: 1 }, { log1p: { path: { value: "starCount", undefined: 0 } } }] },
                    ],
                },
            },
        },
        ...(searchAfter ? { searchAfter } : {}),
    },
    };
};

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Fallback for MongoDB deployments without Atlas Search (e.g. a local mongod).
// Correct but scans the collection, so it is slow on large datasets.
export const buildFallbackFilter = (query, target = "prompts") => {
    const regex = new RegExp(escapeRegex(query), "i");
    const paths = target === "collections" ? COLLECTION_PATHS : PROMPT_PATHS;
    return { $and: [PUBLIC_FILTER, { $or: paths.map(([path]) => ({ [path]: regex })) }] };
};
