"use client"

import { Children, useSyncExternalStore } from "react"
import { AnimatePresence } from "motion/react"

// Column count per breakpoint (Tailwind sm / lg), widest first.
const BREAKPOINTS = [
    ["(min-width: 1024px)", 3],
    ["(min-width: 640px)", 2],
];

const subscribe = (onChange) => {
    const queries = BREAKPOINTS.map(([query]) => window.matchMedia(query));
    queries.forEach((mql) => mql.addEventListener("change", onChange));
    return () => queries.forEach((mql) => mql.removeEventListener("change", onChange));
};

const getColumnCount = () =>
    BREAKPOINTS.find(([query]) => window.matchMedia(query).matches)?.[1] ?? 1;

// Current column count (1 on the server, so hydration always matches).
export const useColumnCount = () => useSyncExternalStore(subscribe, getColumnCount, () => 1);

// Masonry layout that keeps reading order left-to-right:
// item i goes to column i % columns, so appending a page only adds to the
// bottom of each column instead of reshuffling everything (as CSS columns do).
const MasonryGrid = ({ children }) => {
    const columnCount = useColumnCount();

    const columns = Array.from({ length: columnCount }, () => []);
    Children.toArray(children).forEach((child, i) => columns[i % columnCount].push(child));

    return (
        <div className="prompt_layout">
            {columns.map((column, i) => (
                <div key={i} className="flex min-w-0 flex-1 flex-col gap-6">
                    <AnimatePresence>{column}</AnimatePresence>
                </div>
            ))}
        </div>
    );
};

export default MasonryGrid
