"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { trapTab } from "@/utils/focusTrap"

// Each step points at an element marked with `data-tour` (`inside`: within that one). Steps whose element isn't on
// the page (signed out, no collection loaded yet, ...) are skipped.
const STEPS = [
    {
        selector: '[data-tour="search"]',
        title: "Search everything",
        text: "Type a topic, a #tag or a username. Prompts and collections show up together, best starred first.",
        radius: 16,
    },
    {
        selector: '[data-tour="prompt-card"]',
        title: "A prompt",
        text: "Copy it in one click. Click its #tag to find more like it.",
        radius: 20,
    },
    {
        inside: '[data-tour="prompt-card"]',
        selector: '[data-tour="star"]',
        title: "Star what works",
        text: "Stars are public. The most starred prompts rise to the top of the feed.",
        radius: 999,
    },
    {
        inside: '[data-tour="prompt-card"]',
        selector: '[data-tour="save"]',
        title: "Save for later",
        text: "Saves are private. They wait for you under Saved.",
        radius: 999,
    },
    {
        selector: '[data-tour="collection"]',
        title: "Collections",
        text: "A deck of prompts: workflow steps in order, or versions to compare. Open one to flip through it.",
        radius: 20,
    },
    {
        selector: '[data-tour="create"]',
        title: "Share your own",
        text: "Post a single prompt or build a collection from here.",
        radius: 999,
    },
    {
        selector: '[data-tour="saved"]',
        title: "Your saved list",
        text: "Everything you save, prompts and collections, filtered by tag.",
        radius: 999,
    },
    {
        selector: '[data-tour="sign-in"]',
        title: "Join in",
        text: "Sign in to star, save and share prompts.",
        radius: 999,
    },
];

const PAD = 8; // spotlight padding around the target
const GAP = 14; // space between spotlight and tooltip
const EDGE = 16; // keep the tooltip this far from the viewport edges
const LOOK_FOR_MS = 1500; // how long to wait for the first step's element (feed loading)
const LOOK_AGAIN_MS = 300; // later steps: the page is loaded, missing means not there
const SETTLE_MS = 700; // keep measuring while the page scrolls / the card animates in

const spring = { type: "spring", visualDuration: 0.38, bounce: 0.12 };

// The topmost (then leftmost) visible match, ignoring peek cards (inert) and the hidden
// desktop/mobile nav. Not DOM order: the masonry grid lists cards column by column.
const findTarget = (selector) => {
    let best = null;
    let bestRect = null;
    for (const el of document.querySelectorAll(selector)) {
        if (el.closest("[inert]") || el.getClientRects().length === 0) continue;
        const r = el.getBoundingClientRect();
        if (!bestRect || r.top < bestRect.top - 1 || (Math.abs(r.top - bestRect.top) <= 1 && r.left < bestRect.left)) {
            best = el;
            bestRect = r;
        }
    }
    return best;
};

// `inside`: look in the topmost match of that selector (the same card as the step before)
const findStepTarget = (step) =>
    step.inside ? findTarget(step.inside)?.querySelector(step.selector) ?? null : findTarget(step.selector);

// Coach marks: dims the page, cuts a spotlight around one element at a time and explains
// it in a tooltip. Next / Back / Skip, arrow keys, Esc. The page can scroll but not be
// clicked while the tour runs. `onDone(completed)`. Render inside a portal.
const CoachTour = ({ onDone }) => {
    const titleId = useId();
    const textId = useId();
    const reduceMotion = useReducedMotion();
    const [index, setIndex] = useState(0);
    // { rect, position, total } once the current step's element is found
    const [view, setView] = useState(null);
    const [tipHeight, setTipHeight] = useState(180);
    const [viewport, setViewport] = useState(null);
    const direction = useRef(1);
    const shownOnce = useRef(false);
    const tipRef = useRef(null);
    const nextRef = useRef(null);

    const step = STEPS[index];
    const finished = index >= STEPS.length;

    const go = useCallback((delta) => {
        direction.current = delta;
        setIndex((i) => Math.max(0, i + delta));
    }, []);

    useEffect(() => {
        if (finished) onDone(true);
    }, [finished, onDone]);

    // find the step's element, scroll it into view, then track it while it moves
    useEffect(() => {
        if (!step) return;
        let el = null;
        let frame = 0;
        let settleUntil = 0;
        const started = performance.now();
        let timer = 0;

        const measure = () => {
            const r = el.getBoundingClientRect();
            const shown = STEPS.map((s) => !!findStepTarget(s));
            setViewport({ width: window.innerWidth, height: window.innerHeight });
            setView({
                index,
                rect: { top: r.top, left: r.left, width: r.width, height: r.height },
                position: shown.slice(0, index + 1).filter(Boolean).length,
                total: shown.filter(Boolean).length,
            });
            if (performance.now() < settleUntil) frame = requestAnimationFrame(measure);
        };
        const remeasure = () => {
            if (!el) return;
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(measure);
        };

        const locate = () => {
            el = findStepTarget(step);
            if (!el) {
                if (performance.now() - started < (shownOnce.current ? LOOK_AGAIN_MS : LOOK_FOR_MS)) {
                    timer = setTimeout(locate, 100);
                } else if (index + direction.current < 0) {
                    // nothing before this one: go forward instead
                    go(1);
                } else {
                    go(direction.current);
                }
                return;
            }
            shownOnce.current = true;
            el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
            settleUntil = performance.now() + SETTLE_MS;
            remeasure();
        };
        timer = setTimeout(locate, 0);

        window.addEventListener("scroll", remeasure, { passive: true });
        window.addEventListener("resize", remeasure);
        return () => {
            clearTimeout(timer);
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", remeasure);
            window.removeEventListener("resize", remeasure);
        };
    }, [step, index, go, reduceMotion]);

    // the tooltip's real height, to place it above the target when there's no room below
    useEffect(() => {
        const node = tipRef.current;
        if (!node) return;
        const observer = new ResizeObserver(([entry]) => setTipHeight(entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight));
        observer.observe(node);
        return () => observer.disconnect();
    }, [view !== null]); // eslint-disable-line react-hooks/exhaustive-deps

    // keyboard: arrows move, Esc skips; focus the main button on every step
    useEffect(() => {
        if (!view) return;
        nextRef.current?.focus({ preventScroll: true });
    }, [view?.position]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === "Escape") onDone(false);
            else if (e.key === "ArrowRight") go(1);
            else if (e.key === "ArrowLeft" && index > 0) go(-1);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [go, index, onDone]);

    if (finished) return null;

    const rect = view?.rect;
    // what's on screen: the last step whose element was found (the next may still be looked for)
    const shownStep = view ? STEPS[view.index] : step;
    const spot = rect && {
        x: rect.left - PAD,
        y: rect.top - PAD,
        width: rect.width + PAD * 2,
        height: rect.height + PAD * 2,
    };

    let tip = null;
    if (spot && viewport) {
        const width = Math.min(352, viewport.width - EDGE * 2);
        const below = spot.y + spot.height + GAP;
        const above = spot.y - GAP - tipHeight;
        const fitsBelow = below + tipHeight <= viewport.height - EDGE;
        const y = fitsBelow ? below : above >= EDGE ? above : viewport.height - EDGE - tipHeight;
        const centered = spot.x + spot.width / 2 - width / 2;
        tip = {
            width,
            x: Math.min(Math.max(centered, EDGE), viewport.width - EDGE - width),
            y: Math.min(Math.max(y, EDGE), viewport.height - EDGE - tipHeight),
        };
    }

    const isLast = view && view.position === view.total;

    return (
        <motion.div
            className="fixed inset-0 z-[90]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
        >
            {/* blocks clicks on the page while touring (scrolling still works) */}
            <div className="absolute inset-0" />

            {spot ? (
                <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 ring-2 ring-white/90"
                    style={{
                        borderRadius: Math.min(shownStep.radius + PAD, spot.height / 2),
                        boxShadow: "0 0 0 9999px rgba(3, 7, 18, 0.55)",
                    }}
                    initial={spot}
                    animate={spot}
                    transition={spring}
                />
            ) : (
                <div aria-hidden="true" className="absolute inset-0 bg-gray-950/55" />
            )}

            {tip && (
                <motion.div
                    ref={tipRef}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={titleId}
                    aria-describedby={textId}
                    onKeyDown={trapTab}
                    className="absolute left-0 top-0 rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-black/5"
                    style={{ width: tip.width }}
                    initial={{ x: tip.x, y: tip.y + 8, opacity: 0 }}
                    animate={{ x: tip.x, y: tip.y, opacity: 1 }}
                    transition={spring}
                >
                    <p className="text-xs font-semibold uppercase tracking-wider text-orange-500" aria-live="polite">
                        {view.position} of {view.total}
                    </p>
                    <motion.div key={view.index} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                        <h2 id={titleId} className="mt-1 text-lg font-bold text-gray-900">{shownStep.title}</h2>
                        <p id={textId} className="mt-1 text-sm text-gray-600">{shownStep.text}</p>
                    </motion.div>

                    {/* progress dots */}
                    <div aria-hidden="true" className="mt-4 flex gap-1.5">
                        {Array.from({ length: view.total }, (_, i) => (
                            <span
                                key={i}
                                className={`h-1.5 rounded-full transition-all duration-300 ${i + 1 === view.position ? "w-5 bg-gray-900" : "w-1.5 bg-gray-300"}`}
                            />
                        ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => onDone(false)}
                            className="cursor-pointer rounded-full px-2 py-1 text-sm text-gray-500 transition-colors hover:text-gray-900"
                        >
                            Skip tour
                        </button>
                        <div className="flex items-center gap-2">
                            {view.position > 1 && (
                                <button type="button" onClick={() => go(-1)} className="outline_btn cursor-pointer">
                                    Back
                                </button>
                            )}
                            <button ref={nextRef} type="button" onClick={() => (isLast ? onDone(true) : go(1))} className="black_btn cursor-pointer">
                                {isLast ? "Done" : "Next"}
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </motion.div>
    );
};

export default CoachTour
