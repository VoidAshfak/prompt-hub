"use client"

import { useId } from "react"
import { AnimatePresence, motion } from "motion/react"

const OPTIONS = [
    {
        value: "public",
        label: "Public",
        hint: "Anyone can find, copy and save this prompt.",
        icon: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
            </>
        ),
    },
    {
        value: "private",
        label: "Private",
        hint: "Only you can see it, on your profile.",
        icon: (
            <>
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </>
        ),
    },
];

// Segmented Public / Private control. A radio group, so arrow keys move between options.
const VisibilityToggle = ({ value, onChange }) => {
    const name = useId();
    const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];

    return (
        <fieldset>
            <legend className="font-semibold text-base text-gray-700">Visibility</legend>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="relative inline-flex rounded-full border border-gray-200 bg-white/70 p-1 shadow-sm">
                    {OPTIONS.map((option) => {
                        const selected = option.value === current.value;
                        return (
                            <label
                                key={option.value}
                                className={`relative flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-400 ${selected ? "text-white" : "text-gray-600 hover:text-gray-900"}`}
                            >
                                <input
                                    type="radio"
                                    name={name}
                                    value={option.value}
                                    checked={selected}
                                    onChange={() => onChange(option.value)}
                                    className="sr-only"
                                />
                                {selected && (
                                    <motion.span
                                        layoutId={`${name}-pill`}
                                        aria-hidden="true"
                                        className={`absolute inset-0 rounded-full shadow ${option.value === "private" ? "bg-gray-900" : "bg-orange-500"}`}
                                        transition={{ type: "spring", stiffness: 500, damping: 36 }}
                                    />
                                )}
                                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="relative h-4 w-4">
                                    {option.icon}
                                </svg>
                                <span className="relative">{option.label}</span>
                            </label>
                        );
                    })}
                </div>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                        key={current.value}
                        className="text-xs text-gray-500"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                    >
                        {current.hint}
                    </motion.p>
                </AnimatePresence>
            </div>
        </fieldset>
    );
};

export default VisibilityToggle
