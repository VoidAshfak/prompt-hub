"use client"

import { useEffect, useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import MasonryGrid from "@/components/MasonryGrid";
import PromptCard from "@/components/PromptCard";
import TagFilter from "@/components/TagFilter";
import CollectedPrompts from "@/components/CollectedPrompts";
import CollectionGrid from "@/components/CollectionGrid";
import { DeckIcon } from "@/components/CollectionStack";
import { useCollectionStars, useStars } from "@/components/CollectionsProvider";
import ListSwitch from "@/components/ListSwitch";
import { StarIcon } from "@/components/StarButton";
import { formatTag, parseTagKeys } from "@/utils/tags";

// tag chips for an already-loaded list: [{ tag: "#job", count: 2 }, ...]
const countTags = (posts) => {
    const counts = new Map();
    for (const post of posts) {
        for (const key of parseTagKeys(post.tag)) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([key, count]) => ({ tag: formatTag(key), count }));
};

const EmptyMessage = ({ children }) => (
    <motion.div
        className="mt-12 flex flex-col items-center gap-3 text-center text-sm text-gray-500"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
    >
        {children}
    </motion.div>
);

const STARRED_LISTS = [
    { key: "prompts", label: "Prompts", icon: <StarIcon className="h-4 w-4" /> },
    { key: "collections", label: "Collections", icon: <DeckIcon className="h-4 w-4" /> },
];

// Starred tab: starred prompts or starred collections, each with a tag filter
const StarredLists = ({ userId, isOwner }) => {
    const [list, setList] = useState("prompts");
    const stars = useStars();
    const collectionStars = useCollectionStars();
    const noun = list === "prompts" ? "prompts" : "collections";

    const empty = (selected) => (
        <EmptyMessage>
            <StarIcon className="h-8 w-8 text-amber-400" />
            {selected
                ? `No starred ${noun} tagged ${formatTag(selected)}.`
                : isOwner
                    ? `Star ${noun} you like and they will show up here.`
                    : `No starred ${noun} yet.`}
        </EmptyMessage>
    );

    return (
        <>
            <div className="mt-8">
                <ListSwitch label="Starred lists" options={STARRED_LISTS} value={list} onChange={setList} />
            </div>
            {list === "prompts" ? (
                <CollectedPrompts
                    key="prompts"
                    endpoint={`/api/users/${userId}/stars`}
                    tagsEndpoint={`/api/users/${userId}/stars/tags`}
                    // on your own profile, unstarring a card removes it
                    keep={isOwner ? (post) => !stars.loaded || stars.has(post._id) : undefined}
                    empty={empty}
                />
            ) : (
                <CollectedPrompts
                    key="collections"
                    noun="collections"
                    endpoint={`/api/users/${userId}/stars/collections`}
                    tagsEndpoint={`/api/users/${userId}/stars/collections/tags`}
                    keep={isOwner ? (c) => !collectionStars.loaded || collectionStars.has(c._id) : undefined}
                    renderItems={(items) => <CollectionGrid collections={items} />}
                    empty={empty}
                />
            )}
        </>
    );
};

// Collections tab: loads on first open
const UserCollections = ({ userId, isOwner }) => {
    const [result, setResult] = useState({ userId: null, items: [] });
    const loaded = result.userId === userId;

    useEffect(() => {
        const controller = new AbortController();
        fetch(`/api/users/${userId}/collections`, { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : []))
            .then((items) => setResult({ userId, items }))
            .catch((err) => err.name !== "AbortError" && setResult({ userId, items: [] }));
        return () => controller.abort();
    }, [userId]);

    if (!loaded) return <p className="mt-12 text-center text-sm text-gray-400">Loading&hellip;</p>;
    if (!result.items.length) {
        return (
            <EmptyMessage>
                <DeckIcon className="h-8 w-8 text-orange-400" />
                {isOwner ? (
                    <>
                        Bundle prompts into a flashcard deck: workflow steps or versions to compare.
                        <Link href="/create-collection" className="black_btn">Create a collection</Link>
                    </>
                ) : "No collections yet."}
            </EmptyMessage>
        );
    }

    return (
        <div className="mt-8">
            <CollectionGrid
                collections={result.items}
                onDeleted={(id) => setResult((prev) => ({ ...prev, items: prev.items.filter((c) => c._id !== id) }))}
            />
        </div>
    );
};

const Profile = ({ userId, isOwner, name, desc, data, handleEdit, handleDelete }) => {
    const tabsId = useId();
    const [tab, setTab] = useState("prompts");
    const [tag, setTag] = useState(null);

    const tags = countTags(data ?? []);
    const prompts = tag ? data.filter((post) => parseTagKeys(post.tag).includes(tag)) : data ?? [];

    const tabs = [
        { key: "prompts", label: "Prompts", count: data?.length },
        { key: "collections", label: "Collections" },
        { key: "starred", label: "Starred" },
    ];

    return (
        <section className="w-full">
            <h1 className="head_text text-left">
                <span className="blue_gradient">{name} Profile</span>
            </h1>
            <p className="desc text-left">
                {desc}
            </p>

            <div role="tablist" aria-label="Profile sections" className="mt-10 flex gap-6 border-b border-gray-200">
                {tabs.map((t) => {
                    const active = tab === t.key;
                    return (
                        <button
                            key={t.key}
                            type="button"
                            role="tab"
                            id={`${tabsId}-${t.key}`}
                            aria-selected={active}
                            aria-controls={`${tabsId}-${t.key}-panel`}
                            onClick={() => setTab(t.key)}
                            className={`relative flex cursor-pointer items-center gap-1.5 pb-3 text-sm font-semibold transition-colors ${active ? "text-gray-900" : "text-gray-500 hover:text-gray-800"}`}
                        >
                            {t.key === "starred" ? (
                                <StarIcon filled={active} className={`h-4 w-4 ${active ? "text-amber-500" : ""}`} />
                            ) : t.key === "collections" ? (
                                <DeckIcon className={`h-4 w-4 ${active ? "text-orange-500" : ""}`} />
                            ) : null}
                            {t.label}
                            {t.count !== undefined && (
                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium tabular-nums text-gray-500">{t.count}</span>
                            )}
                            {active && (
                                <motion.span
                                    layoutId={`${tabsId}-underline`}
                                    aria-hidden="true"
                                    className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500"
                                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                                />
                            )}
                        </button>
                    );
                })}
            </div>

            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={tab}
                    role="tabpanel"
                    id={`${tabsId}-${tab}-panel`}
                    aria-labelledby={`${tabsId}-${tab}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                >
                    {tab === "prompts" ? (
                        <div className="mt-8 flex flex-col gap-6">
                            <TagFilter tags={tags} value={tag} onChange={setTag} total={data?.length} />
                            {prompts.length ? (
                                <MasonryGrid>
                                    {prompts.map((post, index) => (
                                        <PromptCard
                                            key={post._id}
                                            index={index}
                                            post={post}
                                            handleEdit={handleEdit && (() => handleEdit(post))}
                                            handleDelete={handleDelete && (() => handleDelete(post))}
                                        />
                                    ))}
                                </MasonryGrid>
                            ) : (
                                <EmptyMessage>
                                    {isOwner ? (
                                        <>
                                            You haven&rsquo;t shared any prompts yet.
                                            <Link href="/create-prompt" className="black_btn">Create a prompt</Link>
                                        </>
                                    ) : "No prompts yet."}
                                </EmptyMessage>
                            )}
                        </div>
                    ) : tab === "collections" ? (
                        userId ? <UserCollections userId={userId} isOwner={isOwner} /> : null
                    ) : userId ? (
                        <StarredLists userId={userId} isOwner={isOwner} />
                    ) : null}
                </motion.div>
            </AnimatePresence>
        </section>
    )
}

export default Profile
