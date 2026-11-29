"use client"

import { motion } from "motion/react"
import MasonryGrid, { useColumnCount } from "./MasonryGrid"
import PromptCard from "./PromptCard"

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

// `peek`: the next page's prompts ([] while it loads, null when there is none).
// One per column is shown blurred under the grid; "Load more" turns them into
// regular cards in place (same key), so they sharpen instead of popping in.
const PromptCardList = ({ data, peek, handleTagClick }) => {
    const columns = useColumnCount();
    const peekCount = peek ? columns : 0;
    const peekItems = peek?.slice(0, peekCount) ?? [];

    // One flat array: MasonryGrid's Children.toArray prefixes keys per nested array,
    // so separate lists would remount a card when it moves from the peek into the data.
    const cards = [
        ...(data ?? []).map((post, index) => (
            <PromptCard
                key={post._id}
                index={index % 12 /* stagger restarts for each loaded page */}
                post={post}
                handleTagClick={handleTagClick}
            />
        )),
        ...peekItems.map((post, index) => (
            <PromptCard key={post._id} index={index} post={post} peek />
        )),
        ...Array.from({ length: peekCount - peekItems.length }, (_, i) => (
            <SkeletonCard key={`skeleton-${i}`} index={i} />
        )),
    ];

    return (
        <div className="mt-10">
            <MasonryGrid>{cards}</MasonryGrid>
        </div>
    )
}

export default PromptCardList
