"use client"

import Link from "next/link"
import { signIn, useSession } from "next-auth/react"
import { motion } from "motion/react"
import CollectedPrompts from "@/components/CollectedPrompts"
import { useSaved } from "@/components/CollectionsProvider"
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

const SavedPage = () => {
    const { status } = useSession();
    const saved = useSaved();

    return (
        <section className="w-full">
            <h1 className="head_text text-left">
                <span className="orange_gradient">Saved</span> <span className="blue_gradient">Prompts</span>
            </h1>
            <p className="desc text-left">
                Prompts you bookmarked, newest first. Only you can see this list.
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
                    text="Bookmark prompts you want to come back to and find them here any time."
                    action={
                        <button type="button" onClick={() => signIn("google")} className="black_btn cursor-pointer">
                            Sign in with Google
                        </button>
                    }
                />
            ) : (
                <CollectedPrompts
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
            )}
        </section>
    );
};

export default SavedPage
