"use client"

import { useId } from "react"
import { AnimatePresence, motion } from "motion/react"
import { toTagKey } from "@/utils/tags"

// Row of tag chips above a prompt list: "All" + the list's tags with counts.
// `value` is the selected tag key ("job") or null for all. The active chip's
// background glides between chips.
const TagFilter = ({ tags, value, onChange, total }) => {
    const pillId = useId();
    if (!tags.length) return null;

    const chips = [{ key: null, label: "All", count: total }, ...tags.map((t) => ({ key: toTagKey(t.tag), label: t.tag, count: t.count }))];

    return (
        <div role="group" aria-label="Filter by tag" className="flex flex-wrap gap-2">
            <AnimatePresence initial={false}>
                {chips.map((chip, i) => {
                    const active = chip.key === value;
                    return (
                        <motion.button
                            key={chip.key ?? "__all"}
                            type="button"
                            onClick={() => onChange(chip.key)}
                            aria-pressed={active}
                            className={`relative flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors ${active ? "border-transparent text-white" : "border-gray-200 bg-white/80 text-gray-600 hover:border-gray-300 hover:text-gray-900"}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.03 } }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            whileTap={{ scale: 0.94 }}
                        >
                            {active && (
                                <motion.span
                                    layoutId={pillId}
                                    aria-hidden="true"
                                    className="absolute inset-0 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm"
                                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                                />
                            )}
                            <span className="relative">{chip.label}</span>
                            {chip.count !== undefined && (
                                <span className={`relative text-xs tabular-nums ${active ? "text-white/80" : "text-gray-400"}`}>{chip.count}</span>
                            )}
                        </motion.button>
                    );
                })}
            </AnimatePresence>
        </div>
    );
};

export default TagFilter
