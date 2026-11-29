// Tag helpers shared by the Prompt model, the tags API and the tag input.
//
// A prompt's `tag` is free text and may hold several hashtags ("#job, #interview").
// Each prompt also stores `tagKeys`, the normalized tags (["job", "interview"]),
// indexed so prefix lookups and per-tag counts stay fast.

export const MAX_TAG_SUGGESTIONS = 8;
export const MAX_TAG_LENGTH = 50;

// A tag is a run of characters other than whitespace, commas and "#".
// Keep in sync with the backfill regex in scripts/setup-search.mjs.
const TAG_PATTERN = /[^\s,#]+/g;
const SEPARATOR = /[\s,]/;

// "#WebDev" -> "webdev"
export const toTagKey = (tag) => (tag ?? "").replace(/[\s,#]+/g, "").toLowerCase();

// "#Job, #interview #job" -> ["job", "interview"]
export const parseTagKeys = (text) => [
    ...new Set(((text ?? "").match(TAG_PATTERN) ?? []).map((t) => t.toLowerCase())),
];

export const formatTag = (tagKey) => `#${tagKey}`;

// Splits the input around the tag being typed (the text after the last separator):
// "#job, #inter" -> { before: "#job, ", current: "#inter" }
export const splitCurrentTag = (text) => {
    let i = text.length;
    while (i > 0 && !SEPARATOR.test(text[i - 1])) i--;
    return { before: text.slice(0, i), current: text.slice(i) };
};

// Removes trailing separators: "#job, #ai, " -> "#job, #ai"
export const cleanTagText = (text) => (text ?? "").trim().replace(/[\s,]+$/, "");
