"use client"

import { useEffect, useId, useRef } from "react"
import { motion, useReducedMotion } from "motion/react"
import { StarIcon } from "@/components/StarButton"
import { DeckIcon } from "@/components/CollectionStack"
import { trapTab } from "@/utils/focusTrap"

const SearchIcon = ({ className }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className}>
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4.5 4.5" />
    </svg>
);

const PlusIcon = ({ className }) => (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={className}>
        <path d="M12 5v14M5 12h14" />
    </svg>
);

const FEATURES = [
    { title: "Search", text: "Prompts and collections, one feed", icon: SearchIcon, tile: "bg-gray-900" },
    { title: "Star & save", text: "Rank the best, keep your own", icon: (p) => <StarIcon filled {...p} />, tile: "bg-gradient-to-br from-amber-400 to-orange-500" },
    { title: "Collections", text: "Workflows and versions as decks", icon: DeckIcon, tile: "bg-gradient-to-br from-sky-400 to-blue-600" },
    { title: "Share", text: "Post from the + button", icon: PlusIcon, tile: "bg-gradient-to-br from-emerald-400 to-teal-600" },
];

const panelSpring = { type: "spring", visualDuration: 0.35, bounce: 0.15 };

// First-visit welcome: the feature video (rendered with Remotion from /video) plus a
// short summary. Closing it any way (X, Esc, backdrop, "Show me around") starts the
// coach-mark tour; "Skip the tour" ends onboarding. Render inside a portal.
const WelcomeModal = ({ onClose, onSkip }) => {
    const titleId = useId();
    const textId = useId();
    const startRef = useRef(null);
    const reduceMotion = useReducedMotion();

    // lock page scroll and move focus in; give both back on close
    useEffect(() => {
        const previous = document.activeElement;
        startRef.current?.focus({ preventScroll: true });

        const root = document.documentElement;
        const scrollbar = window.innerWidth - root.clientWidth;
        const saved = { overflow: root.style.overflow, paddingRight: document.body.style.paddingRight };
        root.style.overflow = "hidden";
        if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

        return () => {
            root.style.overflow = saved.overflow;
            document.body.style.paddingRight = saved.paddingRight;
            previous?.focus?.({ preventScroll: true });
        };
    }, []);

    const onKeyDown = (e) => {
        if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
            return;
        }
        trapTab(e);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
            <motion.div
                aria-hidden="true"
                className="absolute inset-0 bg-gray-950/45 backdrop-blur-sm"
                onClick={onClose}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
            />

            <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={textId}
                onKeyDown={onKeyDown}
                className="relative max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl ring-1 ring-black/5"
                initial={{ opacity: 0, y: 28, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.97, transition: { duration: 0.18 } }}
                transition={panelSpring}
            >
                <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
                    {/* no autoplay for reduced motion: the poster shows, controls let them play it */}
                    <video
                        className="h-full w-full object-cover"
                        poster="/tour/welcome-poster.jpg"
                        autoPlay={!reduceMotion}
                        controls={!!reduceMotion}
                        muted
                        loop
                        playsInline
                        preload="auto"
                        aria-label="Video: searching prompts, starring and saving, opening a collection, and creating your own"
                    >
                        <source src="/tour/welcome.mp4" type="video/mp4" />
                    </video>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close and start the tour"
                        title="Close"
                        className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-md ring-1 ring-black/5 transition-colors hover:bg-white hover:text-gray-900"
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="h-4 w-4">
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </div>

                <div className="p-6 sm:p-8">
                    <h2 id={titleId} className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
                        Welcome to <span className="orange_gradient">Prompt Hub</span>
                    </h2>
                    <p id={textId} className="mt-2 text-sm text-gray-600 sm:text-base">
                        That&apos;s the whole idea in 18 seconds. Close this and we&apos;ll point out where everything lives on the page.
                    </p>

                    <motion.ul
                        className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
                        initial="hidden"
                        animate="show"
                        variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } } }}
                    >
                        {FEATURES.map((feature) => (
                            <motion.li
                                key={feature.title}
                                className="rounded-2xl border border-gray-100 bg-gray-50/70 p-3"
                                variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
                            >
                                <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm ${feature.tile}`}>
                                    <feature.icon className="h-4.5 w-4.5" />
                                </span>
                                <span className="mt-2 block text-sm font-semibold text-gray-900">{feature.title}</span>
                                <span className="block text-xs text-gray-500">{feature.text}</span>
                            </motion.li>
                        ))}
                    </motion.ul>

                    <div className="mt-7 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
                        <button
                            type="button"
                            onClick={onSkip}
                            className="cursor-pointer rounded-full px-4 py-1.5 text-sm text-gray-500 transition-colors hover:text-gray-900"
                        >
                            Skip the tour
                        </button>
                        <button ref={startRef} type="button" onClick={onClose} className="black_btn cursor-pointer">
                            Show me around
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default WelcomeModal
