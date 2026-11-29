"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import MasonryGrid from "@/components/MasonryGrid";
import PromptCard from "@/components/PromptCard";
import TagFilter from "@/components/TagFilter";
import CollectedPrompts from "@/components/CollectedPrompts";
import { useStars } from "@/components/CollectionsProvider";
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

const Profile = ({ userId, isOwner, name, desc, data, handleEdit, handleDelete }) => {
    const tabsId = useId();
    const [tab, setTab] = useState("prompts");
    const [tag, setTag] = useState(null);
    const stars = useStars();

    const tags = countTags(data ?? []);
    const prompts = tag ? data.filter((post) => parseTagKeys(post.tag).includes(tag)) : data ?? [];

    const tabs = [
        { key: "prompts", label: "Prompts", count: data?.length },
        { key: "starred", label: "Starred", icon: true },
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
                            {t.icon && <StarIcon filled={active} className={`h-4 w-4 ${active ? "text-amber-500" : ""}`} />}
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
                    ) : userId ? (
                        <CollectedPrompts
                            endpoint={`/api/users/${userId}/stars`}
                            tagsEndpoint={`/api/users/${userId}/stars/tags`}
                            // on your own profile, unstarring a card removes it
                            keep={isOwner ? (post) => !stars.loaded || stars.has(post._id) : undefined}
                            empty={(selected) => (
                                <EmptyMessage>
                                    <StarIcon className="h-8 w-8 text-amber-400" />
                                    {selected
                                        ? `No starred prompts tagged ${formatTag(selected)}.`
                                        : isOwner
                                            ? "Star prompts you like and they will show up here."
                                            : "No starred prompts yet."}
                                </EmptyMessage>
                            )}
                        />
                    ) : null}
                </motion.div>
            </AnimatePresence>
        </section>
    )
}

export default Profile
