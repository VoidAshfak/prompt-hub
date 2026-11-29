import { PUBLIC_FILTER } from "./visibility.js";

// Prompt search backed by MongoDB Atlas Search.
//
// The Atlas Search index (definition below, created by `npm run search:setup`)
// indexes prompt text, tag and the creator's username both as full words and as
// edge n-grams, so results appear while typing ("linke" -> LinkedIn) and tolerate
// one typo ("linkdin" -> LinkedIn).

export const SEARCH_INDEX_NAME = "prompts_search";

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

const MAX_QUERY_LENGTH = 200;

export const normalizeQuery = (q) => (q ?? "").trim().slice(0, MAX_QUERY_LENGTH);

// Relevance: tag and username matches rank above matches inside the prompt body.
// The text score is then multiplied by 1 + ln(1 + stars): 0 stars x1, 10 stars x3.4,
// 100 stars x5.6. A popular prompt climbs, but a weak match can't beat a strong one.
export const buildSearchStage = (query, searchAfter) => ({
    $search: {
        index: SEARCH_INDEX_NAME,
        compound: {
            should: [
                // search-as-you-type on every word, in any order, 1 typo allowed
                ...[
                    ["tag", 3],
                    ["creatorUsername", 2],
                    ["prompt", 1],
                ].map(([path, boost]) => ({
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
                        path: ["tag", "creatorUsername", "prompt"],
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
});

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Fallback for MongoDB deployments without Atlas Search (e.g. a local mongod).
// Correct but scans the collection, so it is slow on large datasets.
export const buildFallbackFilter = (query) => {
    const regex = new RegExp(escapeRegex(query), "i");
    return { $and: [PUBLIC_FILTER, { $or: [{ prompt: regex }, { tag: regex }, { creatorUsername: regex }] }] };
};
