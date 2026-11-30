"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { AnimatePresence, motion } from "motion/react"
import { useCollectionStars, useStars } from "@/components/CollectionsProvider"
import { useToast } from "@/components/ToastProvider"

const SPARKS = Array.from({ length: 5 }, (_, i) => {
    const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * 14, y: Math.sin(angle) * 14 };
});

export const StarIcon = ({ filled, className }) => (
    <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        className={className}
    >
        <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" />
    </svg>
);

const formatCount = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));

// Star toggle with the item's star count. Stars rank prompts (feed, search) and
// collections (home shelf) higher, and starred items show on the user's profile.
// Signed-out users get a sign-in toast.
// `target`: "prompt" (promptId) or "collection" (promptId is then the collection's id).
const StarButton = ({ promptId, starCount = 0, target = "prompt" }) => {
    // both hooks always run (rules of hooks); the target picks the store
    const promptStars = useStars();
    const collectionStars = useCollectionStars();
    const stars = target === "collection" ? collectionStars : promptStars;
    const { toast } = useToast();
    const starred = stars.has(promptId);
    const count = stars.count(promptId, starCount);
    const [burst, setBurst] = useState(0); // bumps on every star to replay the sparks
    const [direction, setDirection] = useState(1); // count rolls up on star, down on unstar

    // one toast per prompt: starring/unstarring quickly updates it instead of stacking
    const toastId = `star-${promptId}`;

    const notify = (result, retry) => {
        if (!result) return;
        if (result.error) {
            toast({
                id: toastId,
                variant: "error",
                title: "Couldn’t update the star",
                description: "Check your connection and try again.",
                action: { label: "Retry", onClick: retry },
            });
            return;
        }
        toast({
            id: toastId,
            icon: <StarIcon filled={result.on} className="h-4 w-4" />,
            tone: result.on ? "amber" : "gray",
            title: result.on ? "Starred" : "Star removed",
            description: result.on
                ? "It ranks higher and shows on your profile’s Starred tab."
                : "It no longer shows on your profile.",
            action: {
                label: "Undo",
                onClick: async () => {
                    setDirection(result.on ? -1 : 1);
                    notify(await stars.set(promptId, !result.on), () => {});
                },
            },
        });
    };

    const handleClick = async () => {
        if (!stars.signedIn) {
            toast({
                id: "sign-in",
                variant: "info",
                title: `Sign in to star ${target}s`,
                description: `Stars help great ${target}s rank higher.`,
                action: { label: "Sign in", onClick: () => signIn("google") },
            });
            return;
        }
        if (!stars.loaded) return;
        setDirection(starred ? -1 : 1);
        if (!starred) setBurst((n) => n + 1);
        const on = !starred;
        notify(await stars.toggle(promptId, count), async () => notify(await stars.set(promptId, on), () => {}));
    };

    const label = !stars.signedIn
        ? `Sign in to star this ${target} (${count} stars)`
        : `${starred ? "Unstar" : "Star"} this ${target} (${count} ${count === 1 ? "star" : "stars"})`;

    return (
        <motion.button
            type="button"
            data-tour="star"
            onClick={handleClick}
            aria-label={label}
            aria-pressed={stars.signedIn ? starred : undefined}
            title={starred ? "Starred" : "Star"}
            className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums transition-colors ${starred ? "border-amber-300 bg-amber-50 text-amber-600" : "border-gray-200 bg-white/60 text-gray-500 hover:border-gray-300 hover:text-gray-700"}`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
        >
            <span className="relative flex">
                {/* sparks, replayed by a new key on every star */}
                <AnimatePresence>
                    {starred && burst > 0 && (
                        <motion.span key={burst} aria-hidden="true" className="pointer-events-none absolute inset-0" exit={{ opacity: 0 }}>
                            {SPARKS.map((p, i) => (
                                <motion.span
                                    key={i}
                                    className="absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 h-1 w-1 rounded-full bg-amber-400"
                                    initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                                    animate={{ x: p.x, y: p.y, scale: 0, opacity: 0 }}
                                    transition={{ duration: 0.5, ease: "easeOut" }}
                                />
                            ))}
                        </motion.span>
                    )}
                </AnimatePresence>
                <motion.span
                    className="flex"
                    animate={starred ? { rotate: [0, -20, 15, 0], scale: [1, 1.35, 1] } : { rotate: 0, scale: 1 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                >
                    <StarIcon filled={starred} className="h-3.5 w-3.5" />
                </motion.span>
            </span>

            {/* count rolls up or down when it changes */}
            <span className="relative inline-flex h-4 min-w-[1ch] overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                    <motion.span
                        key={count}
                        custom={direction}
                        className="block leading-4"
                        variants={{
                            enter: (d) => ({ y: d > 0 ? 12 : -12, opacity: 0 }),
                            center: { y: 0, opacity: 1 },
                            exit: (d) => ({ y: d > 0 ? -12 : 12, opacity: 0 }),
                        }}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    >
                        {formatCount(count)}
                    </motion.span>
                </AnimatePresence>
            </span>
        </motion.button>
    );
};

export default StarButton
