// Shared by the collection API (validation) and the collection form (limits, labels).
// No server imports here: client components use it too.

export const COLLECTION_LIMITS = {
    title: 100,
    description: 300,
    cardTitle: 80,
    cardPrompt: 4000,
    minCards: 2,
    maxCards: 20,
};

// "workflow": cards are steps run in order. "versions": variations of one prompt to compare.
export const COLLECTION_KINDS = {
    workflow: {
        label: "Workflow",
        noun: "step",
        hint: "Steps to run in order, one prompt per step.",
        cardLabel: (i) => `Step ${i + 1}`,
    },
    versions: {
        label: "Versions",
        noun: "version",
        hint: "Different takes on the same prompt, to compare results.",
        cardLabel: (i) => `Version ${String.fromCharCode(65 + i)}`,
    },
};

export const kindOf = (kind) => COLLECTION_KINDS[kind] ?? COLLECTION_KINDS.workflow;

export const normalizeKind = (kind) => (kind === "versions" ? "versions" : "workflow");

const text = (value, max) => String(value ?? "").trim().slice(0, max);

// Request body -> { value } or { error }. Empty cards are dropped.
export const parseCollectionInput = (body) => {
    const { title, description, cardTitle, cardPrompt, minCards, maxCards } = COLLECTION_LIMITS;

    const value = {
        title: text(body?.title, title),
        description: text(body?.description, description),
        kind: normalizeKind(body?.kind),
        tag: text(body?.tag, 200),
        cards: (Array.isArray(body?.cards) ? body.cards : [])
            .map((card) => ({ title: text(card?.title, cardTitle), prompt: text(card?.prompt, cardPrompt) }))
            .filter((card) => card.prompt),
    };

    if (!value.title) return { error: "Give the collection a title." };
    if (value.cards.length < minCards) return { error: `Add at least ${minCards} cards.` };
    if (value.cards.length > maxCards) return { error: `A collection holds up to ${maxCards} cards.` };
    return { value };
};
