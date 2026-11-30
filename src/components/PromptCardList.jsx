"use client"

import { useCallback, useId, useState } from "react"
import { LayoutGroup, motion } from "motion/react"
import MasonryGrid, { useColumnCount } from "./MasonryGrid"
import PromptCard from "./PromptCard"
import CollectionStack from "./CollectionStack"
import CollectionViewer from "./CollectionViewer"
import { formatTag } from "@/utils/tags"

// Placeholder while the next page is being fetched (only ever shown as a peek).
const SkeletonCard = ({ index }) => (
    <motion.div
        className="peek_card w-full"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: index * 0.05 } }}
        exit={{ opacity: 0 }}
    >
        <div className="prompt_card animate-pulse">
            <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-gray-200" />
                <div className="flex flex-col gap-2">
                    <div className="h-3 w-28 rounded bg-gray-200" />
                    <div className="h-2.5 w-40 rounded bg-gray-100" />
                </div>
            </div>
            <div className="mt-5 flex flex-col gap-2">
                <div className="h-2.5 w-full rounded bg-gray-200" />
                <div className="h-2.5 w-5/6 rounded bg-gray-200" />
                <div className="h-2.5 w-2/3 rounded bg-gray-200" />
            </div>
        </div>
    </motion.div>
);

// The feed grid: prompts and collections mixed (`item.type`), in the order given.
// `peek`: the next page's items ([] while it loads, null when there is none). One per
// column is shown blurred under the grid; "Load more" turns them into regular cards in
// place (same key), so they sharpen instead of popping in.
// `handleTagClick(tag)`: keep it stable, collection stacks are memoized on it.
// `onCollectionDeleted(id)`: the owner deleted a collection from its deck.
const PromptCardList = ({ data, peek, handleTagClick, onCollectionDeleted }) => {
    const columns = useColumnCount();
    const groupId = useId();
    const [openId, setOpenId] = useState(null);
    const peekCount = peek ? columns : 0;
    const peekItems = peek?.slice(0, peekCount) ?? [];

    const items = data ?? [];
    const open = items.find((item) => item._id === openId && item.type === "collection") ?? null;
    const close = useCallback(() => setOpenId(null), []);
    // a collection's tag chip searches that tag, like a prompt's tag does
    const onCollectionTag = useCallback((key) => handleTagClick?.(formatTag(key)), [handleTagClick]);

    const card = (item, index, isPeek) =>
        item.type === "collection" ? (
            <CollectionStack
                key={item._id}
                index={index}
                collection={item}
                onOpen={setOpenId}
                onTagClick={isPeek ? undefined : onCollectionTag}
                peek={isPeek}
            />
        ) : (
            <PromptCard
                key={item._id}
                index={index}
                post={item}
                handleTagClick={isPeek ? undefined : handleTagClick}
                peek={isPeek}
            />
        );

    // One flat array: MasonryGrid's Children.toArray prefixes keys per nested array,
    // so separate lists would remount a card when it moves from the peek into the data.
    const cards = [
        ...items.map((item, index) => card(item, index % 12 /* stagger restarts for each loaded page */, false)),
        ...peekItems.map((item, index) => card(item, index, true)),
        ...Array.from({ length: peekCount - peekItems.length }, (_, i) => (
            <SkeletonCard key={`skeleton-${i}`} index={i} />
        )),
    ];

    return (
        <div className="mt-10">
            {/* scopes the stacks' layoutIds, so a deck grows out of its own stack */}
            <LayoutGroup id={groupId}>
                <MasonryGrid>{cards}</MasonryGrid>
                <CollectionViewer collection={open} onClose={close} onDeleted={onCollectionDeleted} onTagClick={onCollectionTag} />
            </LayoutGroup>
        </div>
    )
}

export default PromptCardList
