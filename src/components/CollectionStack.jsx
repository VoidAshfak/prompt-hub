"use client"

import { memo } from "react"
import Image from "next/image"
import { motion } from "motion/react"
import PrivateBadge from "@/components/PrivateBadge"
import SaveButton from "@/components/SaveButton"
import StarButton from "@/components/StarButton"
import { formatTag, parseTagKeys } from "@/utils/tags"
import { kindOf } from "@/utils/collectionInput"

export const DeckIcon = ({ className }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <rect x="3" y="7" width="14" height="14" rx="2.5" />
        <path d="M7 7V5.5A2.5 2.5 0 0 1 9.5 3h9A2.5 2.5 0 0 1 21 5.5v9a2.5 2.5 0 0 1-2.5 2.5H17" />
    </svg>
);

// Accent per kind: workflows are orange (site accent), versions blue.
export const KIND_STYLES = {
    workflow: {
        chip: "bg-orange-50 text-orange-700 ring-orange-200",
        card: "from-white via-white to-orange-50",
        dot: "bg-orange-500",
    },
    versions: {
        chip: "bg-sky-50 text-sky-700 ring-sky-200",
        card: "from-white via-white to-sky-50",
        dot: "bg-sky-500",
    },
};
export const kindStyle = (kind) => KIND_STYLES[kind] ?? KIND_STYLES.workflow;

export const layoutIdFor = (collection) => `collection-${collection._id}`;

// Tag chips of a collection. With `onTagClick(key)` they filter; without, plain labels.
export const CollectionTags = ({ tagKeys, onTagClick, className = "" }) => {
    if (!tagKeys?.length) return null;
    return (
        <div className={`flex flex-wrap gap-1.5 ${className}`}>
            {tagKeys.map((key) =>
                onTagClick ? (
                    <button
                        key={key}
                        type="button"
                        onClick={() => onTagClick(key)}
                        title={`Show collections tagged ${formatTag(key)}`}
                        className="pointer-events-auto cursor-pointer rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100"
                    >
                        {formatTag(key)}
                    </button>
                ) : (
                    <span key={key} className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                        {formatTag(key)}
                    </span>
                )
            )}
        </div>
    );
};

// A collection shown as a stack of cards. The cards behind fan out on hover (CSS
// `rotate`/`translate` properties, so they never fight Motion's transform). Clicking
// opens CollectionViewer; the top card shares its layoutId, so it grows into the dialog.
// The "open" button fills the card underneath its content, so the save/star buttons
// and tag chips above it can be real buttons (buttons can't be nested).
// `onOpen(id)`, `onTagClick(key)`: keep them stable. Memoized: opening one deck must not
// re-render (and re-measure) every stack.
// `peek`: blurred, cut-off preview of the next feed page (not interactive), like PromptCard.
const CollectionStack = memo(function CollectionStack({ collection, index = 0, onOpen, onTagClick, preview = false, peek = false }) {
    const kind = kindOf(collection.kind);
    const style = kindStyle(collection.kind);
    const count = collection.cards.length;
    const first = collection.cards[0];
    const tagKeys = collection.tagKeys ?? parseTagKeys(collection.tag);

    return (
        <motion.div
            className={`group relative w-full pb-5 ${peek ? "peek_card" : "peek_reveal"}`}
            data-tour={peek ? undefined : "collection"}
            inert={peek || undefined}
            aria-hidden={peek || undefined}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut", delay: Math.min(index, 6) * 0.07 } }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
        >
            {/* the cards underneath, peeking out below */}
            {count > 2 && <div aria-hidden="true" className="stack_layer inset-x-6 translate-y-5 rotate-0 group-hover:translate-x-4 group-hover:translate-y-4 group-hover:rotate-3" />}
            <div aria-hidden="true" className="stack_layer inset-x-3 translate-y-2.5 rotate-0 group-hover:-translate-x-3 group-hover:translate-y-2 group-hover:-rotate-2" />

            <motion.div
                layoutId={layoutIdFor(collection)}
                className="stack_card"
                style={{ borderRadius: 16 }}
            >
                <button
                    type="button"
                    onClick={() => onOpen(collection._id)}
                    aria-haspopup="dialog"
                    aria-label={`Open collection: ${collection.title}, ${count} ${kind.noun}s`}
                    className="stack_open absolute inset-0 cursor-pointer rounded-2xl outline-none"
                />
                {/* content lets clicks through to the open button, except its own controls */}
                <div className="pointer-events-none relative flex h-full flex-col">
                <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${style.chip}`}>
                        <DeckIcon className="h-3.5 w-3.5" />
                        {kind.label} &middot; {count} {kind.noun}s
                    </span>
                    <span className="flex items-center gap-2">
                        {collection.visibility === "private" && <PrivateBadge />}
                        {!preview && (
                            <span className="pointer-events-auto">
                                <SaveButton promptId={collection._id} target="collection" />
                            </span>
                        )}
                    </span>
                </div>

                <h3 className="mt-3 line-clamp-2 text-lg font-semibold leading-snug text-gray-900">{collection.title}</h3>
                {collection.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-gray-500">{collection.description}</p>
                )}

                {first && (
                    <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50/80 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                            {kind.cardLabel(0)}{first.title ? ` · ${first.title}` : ""}
                        </p>
                        <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-gray-600">{first.prompt}</p>
                    </div>
                )}

                <CollectionTags tagKeys={tagKeys} onTagClick={onTagClick} className="mt-3" />

                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                    <span className="flex min-w-0 items-center gap-2 text-sm text-gray-600">
                        <Image
                            src={collection.creator?.image || "/assets/images/placeholder.jpeg"}
                            alt=""
                            width={24}
                            height={24}
                            className="rounded-full"
                        />
                        <span className="truncate">{collection.creator?.username}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                        {!preview && (
                            <span className="pointer-events-auto">
                                <StarButton promptId={collection._id} starCount={collection.starCount ?? 0} target="collection" />
                            </span>
                        )}
                        <span
                            aria-hidden="true"
                            className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors group-hover:bg-orange-500 group-hover:text-white"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                <path d="M5 12h14M13 6l6 6-6 6" />
                            </svg>
                        </span>
                    </span>
                </div>
                </div>
            </motion.div>
        </motion.div>
    );
});

export default CollectionStack
