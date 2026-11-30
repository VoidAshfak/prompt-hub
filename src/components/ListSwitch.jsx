"use client"

import { useId } from "react"
import { motion } from "motion/react"

// Small "Prompts | Collections" switch above a list (Saved page, profile Starred tab).
// options: [{ key, label, icon }]
const ListSwitch = ({ options, value, onChange, label }) => {
    const pillId = useId();
    return (
        <div role="tablist" aria-label={label} className="inline-flex rounded-full border border-gray-200 bg-white p-1 shadow-sm">
            {options.map((option) => {
                const active = option.key === value;
                return (
                    <button
                        key={option.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(option.key)}
                        className={`relative flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${active ? "text-white" : "text-gray-600 hover:text-gray-900"}`}
                    >
                        {active && (
                            <motion.span
                                layoutId={pillId}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-full bg-gray-900 shadow"
                                transition={{ type: "spring", stiffness: 500, damping: 38 }}
                            />
                        )}
                        <span className="relative flex">{option.icon}</span>
                        <span className="relative">{option.label}</span>
                    </button>
                );
            })}
        </div>
    );
};

export default ListSwitch
