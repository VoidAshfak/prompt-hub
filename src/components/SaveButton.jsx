"use client"

import { useRouter } from "next/navigation"
import { signIn } from "next-auth/react"
import { motion } from "motion/react"
import { useSaved, useSavedCollections } from "@/components/CollectionsProvider"
import { useToast } from "@/components/ToastProvider"

export const BookmarkIcon = ({ filled, className }) => (
    <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
    >
        <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4Z" />
    </svg>
);

// Bookmark toggle: saves the prompt (or collection) to the user's private Saved page.
// Signed-out users get a toast with a sign-in button.
// `target`: "prompt" (promptId) or "collection" (promptId is then the collection's id).
const SaveButton = ({ promptId, target = "prompt", className = "copy_btn relative" }) => {
    // both hooks always run (rules of hooks); the target picks the store
    const savedPrompts = useSaved();
    const savedCollections = useSavedCollections();
    const saved = target === "collection" ? savedCollections : savedPrompts;
    const savedPage = target === "collection" ? "/saved?tab=collections" : "/saved";
    const { toast } = useToast();
    const router = useRouter();
    const isSaved = saved.has(promptId);
    const toastId = `save-${promptId}`; // one toast per prompt, updated on repeat clicks

    const notify = (result, retry) => {
        if (!result) return;
        if (result.error) {
            toast({
                id: toastId,
                variant: "error",
                title: `Couldn’t update your saved ${target}s`,
                description: "Check your connection and try again.",
                action: { label: "Retry", onClick: retry },
            });
            return;
        }
        toast({
            id: toastId,
            icon: <BookmarkIcon filled={result.on} className="h-4 w-4" />,
            tone: result.on ? "orange" : "gray",
            title: result.on ? "Saved" : "Removed from saved",
            description: result.on ? "Find it any time under Saved." : undefined,
            action: result.on
                ? { label: "View", onClick: () => router.push(savedPage) }
                : { label: "Undo", onClick: async () => notify(await saved.set(promptId, true), () => {}) },
        });
    };

    const handleClick = async () => {
        if (!saved.signedIn) {
            toast({
                id: "sign-in",
                variant: "info",
                title: `Sign in to save ${target}s`,
                description: `Keep ${target}s you like in one place.`,
                action: { label: "Sign in", onClick: () => signIn("google") },
            });
            return;
        }
        const on = !isSaved;
        notify(await saved.toggle(promptId), async () => notify(await saved.set(promptId, on), () => {}));
    };

    const label = !saved.signedIn ? `Sign in to save ${target}s` : isSaved ? "Remove from saved" : `Save ${target}`;

    return (
        <motion.button
            type="button"
            data-tour="save"
            onClick={handleClick}
            aria-label={label}
            aria-pressed={saved.signedIn ? isSaved : undefined}
            title={label}
            className={className}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.85 }}
            animate={{ backgroundColor: isSaved ? "rgba(255, 237, 213, 1)" : "rgba(255, 255, 255, 0.1)" }} // orange-100
            transition={{ backgroundColor: { duration: 0.25 } }}
        >
            <motion.span
                key={isSaved ? "saved" : "unsaved"}
                className={`flex ${isSaved ? "text-orange-500" : "text-gray-500"}`}
                // saving drops the bookmark in with a small bounce; unsaving just settles
                initial={isSaved ? { y: -6, scale: 0.7 } : false}
                animate={{ y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 600, damping: 15 }}
            >
                <BookmarkIcon filled={isSaved} className="h-3.5 w-3.5" />
            </motion.span>
        </motion.button>
    );
};

export default SaveButton
