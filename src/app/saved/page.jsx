"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { signIn, useSession } from "next-auth/react"
import { motion } from "motion/react"
import CollectedPrompts from "@/components/CollectedPrompts"
import CollectionGrid from "@/components/CollectionGrid"
import { DeckIcon } from "@/components/CollectionStack"
import ListSwitch from "@/components/ListSwitch"
import { useSaved, useSavedCollections } from "@/components/CollectionsProvider"
import { BookmarkIcon } from "@/components/SaveButton"
import { formatTag } from "@/utils/tags"

const EmptyState = ({ title, text, action }) => (
    <motion.div
        className="mx-auto mt-12 flex max-w-sm flex-col items-center text-center"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
    >
        <motion.div
            className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 shadow-inner"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
            <BookmarkIcon filled className="h-7 w-7 text-orange-500" />
        </motion.div>
        <h2 className="mt-5 text-lg font-semibold text-gray-900">{title}</h2>
        <p className="mt-1 text-sm text-gray-500">{text}</p>
        {action && <div className="mt-5">{action}</div>}
    </motion.div>
);

const TABS = [
    { key: "prompts", label: "Prompts", icon: <BookmarkIcon className="h-4 w-4" /> },
    { key: "collections", label: "Collections", icon: <DeckIcon className="h-4 w-4" /> },
];

const SavedLists = () => {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const tab = searchParams.get("tab") === "collections" ? "collections" : "prompts";
    const saved = useSaved();
    const savedCollections = useSavedCollections();
    const [deleted, setDeleted] = useState(() => new Set()); // collections deleted from here

    // the tab lives in the URL (?tab=collections), so links and Back work
    const setTab = (key) => router.replace(key === "collections" ? `${pathname}?tab=collections` : pathname, { scroll: false });

    return (
        <>
            <div className="mt-8">
                <ListSwitch label="Saved lists" options={TABS} value={tab} onChange={setTab} />
            </div>

            {tab === "prompts" ? (
                <CollectedPrompts
                    key="prompts"
                    endpoint="/api/saved"
                    tagsEndpoint="/api/saved/tags"
                    // removing the bookmark on a card here removes the card
                    keep={(post) => !saved.loaded || saved.has(post._id)}
                    empty={(tag) =>
                        tag ? (
                            <EmptyState title="Nothing here" text={`No saved prompts tagged ${formatTag(tag)}.`} />
                        ) : (
                            <EmptyState
                                title="No saved prompts yet"
                                text="Tap the bookmark on any prompt to save it here."
                                action={<Link href="/" className="black_btn">Browse prompts</Link>}
                            />
                        )
                    }
                />
            ) : (
                <CollectedPrompts
                    key="collections"
                    noun="collections"
                    endpoint="/api/collections/saved"
                    tagsEndpoint="/api/collections/saved/tags"
                    keep={(c) => !deleted.has(c._id) && (!savedCollections.loaded || savedCollections.has(c._id))}
                    renderItems={(items) => (
                        <CollectionGrid
                            collections={items}
                            onDeleted={(id) => setDeleted((prev) => new Set(prev).add(id))}
                        />
                    )}
                    empty={(tag) =>
                        tag ? (
                            <EmptyState title="Nothing here" text={`No saved collections tagged ${formatTag(tag)}.`} />
                        ) : (
                            <EmptyState
                                title="No saved collections yet"
                                text="Tap the bookmark on any collection to keep the whole deck here."
                                action={<Link href="/" className="black_btn">Browse collections</Link>}
                            />
                        )
                    }
                />
            )}
        </>
    );
};

const SavedPage = () => {
    const { status } = useSession();

    return (
        <section className="w-full">
            <h1 className="head_text text-left">
                <span className="orange_gradient">Saved</span>
            </h1>
            <p className="desc text-left">
                Prompts and collections you bookmarked, newest first. Only you can see this list.
            </p>

            {status === "loading" ? (
                <div className="mt-20 flex justify-center">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-300 border-r-transparent" role="status">
                        <span className="sr-only">Loading…</span>
                    </div>
                </div>
            ) : status === "unauthenticated" ? (
                <EmptyState
                    title="Sign in to see your saved prompts"
                    text="Bookmark prompts and collections you want to come back to and find them here any time."
                    action={
                        <button type="button" onClick={() => signIn("google")} className="black_btn cursor-pointer">
                            Sign in with Google
                        </button>
                    }
                />
            ) : (
                // useSearchParams needs a Suspense boundary on a statically rendered page
                <Suspense>
                    <SavedLists />
                </Suspense>
            )}
        </section>
    );
};

export default SavedPage
