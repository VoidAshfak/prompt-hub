"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "motion/react"
import { DeckIcon } from "@/components/CollectionStack"

const OPTIONS = [
    {
        href: "/create-prompt",
        title: "Single prompt",
        text: "One prompt to share with everyone.",
        tile: "from-amber-400 to-orange-500",
        icon: (
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                <rect x="5" y="3" width="14" height="18" rx="2.5" />
                <path d="M9 8h6M9 12h6M9 16h3" />
            </svg>
        ),
    },
    {
        href: "/create-collection",
        title: "Collection",
        text: "A deck of prompts: workflow steps or versions to compare.",
        tile: "from-sky-400 to-blue-600",
        icon: <DeckIcon className="h-5 w-5" />,
    },
];

// "+" button in the navbar: opens a small menu to create a single prompt or a collection.
// Closes on outside click, Escape, choosing an option and navigation. Arrow keys move
// between the options.
const CreateMenu = () => {
    const pathname = usePathname();
    const menuId = useId();
    // remembers the path it was opened on, so navigating closes it (no effect needed)
    const [openPath, setOpenPath] = useState(null);
    const open = openPath === pathname;
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const itemRefs = useRef([]);

    const close = (refocus) => {
        setOpenPath(null);
        if (refocus) buttonRef.current?.focus();
    };

    useEffect(() => {
        if (!open) return;
        itemRefs.current[0]?.focus();
        const onPointerDown = (e) => rootRef.current && !rootRef.current.contains(e.target) && setOpenPath(null);
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    const onKeyDown = (e) => {
        if (e.key === "Escape") return close(true);
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const items = itemRefs.current.filter(Boolean);
        const at = items.indexOf(document.activeElement);
        items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    };

    return (
        <div ref={rootRef} className="relative" onKeyDown={open ? onKeyDown : undefined}>
            <motion.button
                ref={buttonRef}
                type="button"
                data-tour="create"
                onClick={() => setOpenPath(open ? null : pathname)}
                aria-label="Create"
                title="Create"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                className={`flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-full border transition-colors ${open ? "border-gray-900 bg-white text-gray-900" : "border-gray-900 bg-gray-900 text-white hover:bg-white hover:text-gray-900"}`}
                whileTap={{ scale: 0.9 }}
            >
                <motion.svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    className="h-4 w-4"
                    animate={{ rotate: open ? 45 : 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                >
                    <path d="M12 5v14M5 12h14" />
                </motion.svg>
            </motion.button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        id={menuId}
                        role="menu"
                        aria-label="Create"
                        className="absolute right-0 top-full z-50 mt-3 w-72 origin-top-right rounded-2xl border border-gray-100 bg-white p-2 shadow-xl"
                        initial={{ opacity: 0, scale: 0.95, y: -6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -6 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                    >
                        <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Create</p>
                        {OPTIONS.map((option, i) => (
                            <Link
                                key={option.href}
                                ref={(el) => { itemRefs.current[i] = el; }}
                                href={option.href}
                                role="menuitem"
                                onClick={() => close(false)}
                                className="group flex items-start gap-3 rounded-xl p-3 outline-none transition-colors hover:bg-gray-50 focus-visible:bg-gray-50"
                            >
                                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm transition-transform duration-200 group-hover:scale-105 ${option.tile}`}>
                                    {option.icon}
                                </span>
                                <span className="min-w-0">
                                    <span className="block text-sm font-semibold text-gray-900">{option.title}</span>
                                    <span className="block text-xs text-gray-500">{option.text}</span>
                                </span>
                            </Link>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CreateMenu
