"use client"

import { useEffect, useId, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { parseTagKeys, splitCurrentTag, toTagKey } from "@/utils/tags"

const DEBOUNCE_MS = 150;

const formatCount = (n) => `${n.toLocaleString()} ${n === 1 ? "prompt" : "prompts"}`;

// Tag field with autocomplete for several hashtags ("#job, #interview"): suggests existing
// tags that start with the one being typed, most used first, with how many prompts use
// each. Tags already in the field are skipped. Keyboard: arrows, Enter/Tab, Escape.
const TagInput = ({ id, value, onChange, invalid, placeholder }) => {
    const listId = useId();
    const { before, current } = splitCurrentTag(value);
    const key = toTagKey(current);
    const entered = new Set(parseTagKeys(before));

    const [focused, setFocused] = useState(false);
    const [dismissed, setDismissed] = useState(false); // closed with Escape or after picking
    const [result, setResult] = useState({ key: null, tags: [] });
    // highlighted option, tied to the text it was chosen for, so typing resets it
    const [active, setActive] = useState({ key: null, index: -1 });
    const activeIndex = active.key === key ? active.index : -1;

    useEffect(() => {
        if (!focused) return;
        const controller = new AbortController();
        const timer = setTimeout(() => {
            fetch(`/api/tags?q=${encodeURIComponent(key)}`, { signal: controller.signal })
                .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
                .then((tags) => setResult({ key, tags }))
                .catch((err) => {
                    if (err.name !== "AbortError") setResult({ key, tags: [] });
                });
        }, DEBOUNCE_MS);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [key, focused]);

    // While the next request is in flight, narrow the previous results by prefix,
    // so the list reacts on every keystroke without waiting for the server.
    const tags = result.tags.filter((t) => {
        const tagKey = toTagKey(t.tag);
        return tagKey.startsWith(key) && !entered.has(tagKey);
    });
    const open = focused && !dismissed && tags.length > 0;

    // replace the tag being typed, then leave room for the next one
    const select = (tag) => {
        onChange(`${before}${tag}, `);
        setDismissed(true);
    };

    const move = (step) => {
        if (!open) {
            setDismissed(false);
            return;
        }
        const next = activeIndex < 0 && step < 0 ? tags.length - 1 : (activeIndex + step + tags.length) % tags.length;
        setActive({ key, index: next });
    };

    const handleKeyDown = (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            move(e.key === "ArrowDown" ? 1 : -1);
        } else if ((e.key === "Enter" || e.key === "Tab") && open && activeIndex >= 0) {
            if (e.key === "Enter") e.preventDefault(); // pick the tag instead of submitting
            select(tags[activeIndex].tag);
        } else if (e.key === "Escape" && open) {
            e.preventDefault();
            setDismissed(true);
        }
    };

    return (
        <div className="relative">
            <input
                id={id}
                name="tag"
                type="text"
                role="combobox"
                autoComplete="off"
                spellCheck={false}
                aria-autocomplete="list"
                aria-expanded={open}
                aria-controls={listId}
                aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
                aria-invalid={invalid}
                value={value}
                onChange={(e) => {
                    onChange(e.target.value);
                    setDismissed(false);
                }}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                    setFocused(true);
                    setDismissed(false);
                }}
                onBlur={() => setFocused(false)}
                placeholder={placeholder}
                required
                className="form_input"
            />

            <span role="status" className="sr-only">
                {open ? `${tags.length} tag ${tags.length === 1 ? "suggestion" : "suggestions"}` : ""}
            </span>

            <AnimatePresence>
                {open && (
                    <motion.ul
                        id={listId}
                        role="listbox"
                        aria-label="Tag suggestions"
                        className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 origin-top overflow-y-auto rounded-lg border border-gray-200 bg-white/95 p-1 shadow-xl backdrop-blur"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                    >
                        {tags.map((t, i) => {
                            const selected = i === activeIndex;
                            // tags come back as "#" + key, so the typed prefix starts at index 1
                            const typed = t.tag.slice(1, 1 + key.length);
                            const rest = t.tag.slice(1 + key.length);
                            return (
                                <motion.li
                                    key={t.tag}
                                    id={`${listId}-${i}`}
                                    role="option"
                                    aria-selected={selected}
                                    className={`relative flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm transition-colors ${selected ? "text-orange-700" : "text-gray-700"}`}
                                    initial={{ opacity: 0, x: -6 }}
                                    animate={{ opacity: 1, x: 0, transition: { duration: 0.15, delay: Math.min(i, 6) * 0.02 } }}
                                    onMouseDown={(e) => e.preventDefault()} // keep focus in the input
                                    onMouseMove={() => !selected && setActive({ key, index: i })}
                                    onClick={() => select(t.tag)}
                                >
                                    {/* highlight glides between options */}
                                    {selected && (
                                        <motion.span
                                            layoutId={`${listId}-highlight`}
                                            aria-hidden="true"
                                            className="absolute inset-0 rounded-md bg-orange-50"
                                            transition={{ type: "spring", stiffness: 600, damping: 40 }}
                                        />
                                    )}
                                    <span className="relative truncate">
                                        <span className="text-gray-400">#</span>
                                        <span className="font-semibold">{typed}</span>
                                        {rest}
                                    </span>
                                    <span className="relative shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs tabular-nums text-gray-500">
                                        {formatCount(t.count)}
                                    </span>
                                </motion.li>
                            );
                        })}
                    </motion.ul>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TagInput
