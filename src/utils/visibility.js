// Prompt visibility. Prompts without the field (created before it existed) are public.

export const VISIBILITIES = ["public", "private"];

export const normalizeVisibility = (value) => (value === "private" ? "private" : "public");

// Mongo filter: prompts anyone may see
export const PUBLIC_FILTER = { visibility: { $ne: "private" } };

// Mongo filter: prompts this user may see (public ones + their own private ones)
export const visibleTo = (userId) =>
    userId ? { $or: [PUBLIC_FILTER, { creator: userId }] } : PUBLIC_FILTER;

export const canView = (prompt, userId) =>
    prompt?.visibility !== "private" || (!!userId && String(prompt.creator?._id ?? prompt.creator) === String(userId));
