"use client"

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useTransform } from "motion/react"
import PrivateBadge from "@/components/PrivateBadge"
import { CollectionTags, DeckIcon, kindStyle, layoutIdFor } from "@/components/CollectionStack"
import SaveButton from "@/components/SaveButton"
import StarButton from "@/components/StarButton"
import { parseTagKeys } from "@/utils/tags"
import { useToast } from "@/components/ToastProvider"
import { kindOf } from "@/utils/collectionInput"

const VISIBLE = 3;       // cards drawn in the deck: the front one + two behind it
const OFFSET = 14;       // px each card behind sits lower
const SCALE_STEP = 0.05; // and smaller
const FLY = 560;         // px a card travels when flipped away
const SWIPE = 110;       // px (offset + flick) that counts as a swipe

// Short, slightly springy moves: a flip settles in ~0.3s.
const cardSpring = { type: "spring", visualDuration: 0.28, bounce: 0.14 };
const panelSpring = { type: "spring", visualDuration: 0.34, bounce: 0.12 };

// Cards behind the front one sit lower and smaller. Going forward, the front card
// flies off to the left and the rest move up; going back, it returns from the left.
// `custom` is { dir, depth }: dir 1 = forward, -1 = back, 0 = first deal.
const cardVariants = {
    enter: ({ dir, depth }) =>
        dir < 0 && depth === 0
            ? { x: -FLY, y: 0, scale: 1, opacity: 0 }
            : { x: 0, y: (depth + 1) * OFFSET + (dir === 0 ? 40 : 0), scale: 1 - (depth + 1) * SCALE_STEP, opacity: 0 },
    place: ({ dir, depth }) => ({
        x: 0,
        y: depth * OFFSET,
        scale: 1 - depth * SCALE_STEP,
        opacity: 1,
        // first deal: the front card lands last
        transition: { ...cardSpring, delay: dir === 0 ? 0.04 + (VISIBLE - 1 - depth) * 0.04 : 0 },
    }),
    // exiting cards only get AnimatePresence's custom ({ dir })
    exit: ({ dir }) =>
        dir > 0
            ? { x: -FLY, opacity: 0, transition: { duration: 0.26, ease: [0.4, 0, 0.8, 0.6] } }
            : { y: VISIBLE * OFFSET, scale: 1 - VISIBLE * SCALE_STEP, opacity: 0, transition: { duration: 0.18 } },
};

const subscribeNoop = () => () => {};
const useIsClient = () => useSyncExternalStore(subscribeNoop, () => true, () => false);

const useCopy = () => {
    const { toast } = useToast();
    return useCallback(async (text, title) => {
        try {
            await navigator.clipboard.writeText(text);
            toast({ id: "copy", title, description: "Paste it into your favourite AI tool." });
            return true;
        } catch {
            toast({
                id: "copy",
                variant: "error",
                title: "Couldn’t copy",
                description: "Your browser blocked clipboard access. Select the text and copy it instead.",
            });
            return false;
        }
    }, [toast]);
};

const CopyButton = ({ text, title, label = "Copy", dark = false, className = "" }) => {
    const copy = useCopy();
    const [copied, setCopied] = useState(false);
    const timer = useRef(null);
    useEffect(() => () => clearTimeout(timer.current), []);

    const onClick = async () => {
        if (!(await copy(text, title))) return;
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1800);
    };

    return (
        <motion.button
            type="button"
            onClick={onClick}
            whileTap={{ scale: 0.92 }}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${copied ? "border-green-200 bg-green-50 text-green-700" : dark ? "border-gray-900 bg-gray-900 text-white hover:bg-white hover:text-gray-900" : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:text-gray-900"} ${className}`}
        >
            <AnimatePresence mode="wait" initial={false}>
                <motion.svg
                    key={copied ? "tick" : "copy"}
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                >
                    {copied ? <path d="m5 12 5 5 9-10" /> : (
                        <>
                            <rect x="9" y="9" width="11" height="11" rx="2" />
                            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
                        </>
                    )}
                </motion.svg>
            </AnimatePresence>
            {copied ? "Copied" : label}
        </motion.button>
    );
};

// Swipe with plain pointer events that set the card's `x` motion value. Not Motion's
// `drag`: it gives each card a projection node, and every flip (a new front card) then
// re-measures the layout and page scroll, forcing a reflow of the whole page.
const useSwipe = (x, { enabled, canNext, canPrev, onStep }) => {
    const gesture = useRef(null);

    const onPointerDown = (e) => {
        if (!enabled || e.button !== 0 || e.target.closest("button")) return;
        gesture.current = { id: e.pointerId, startX: e.clientX, lastX: e.clientX, lastT: e.timeStamp, velocity: 0 };
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e) => {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        const dt = e.timeStamp - g.lastT;
        if (dt > 0) g.velocity = ((e.clientX - g.lastX) / dt) * 1000; // px/s
        g.lastX = e.clientX;
        g.lastT = e.timeStamp;
        const dx = e.clientX - g.startX;
        // resist when there is no card that way
        const blocked = (dx < 0 && !canNext) || (dx > 0 && !canPrev);
        x.set(blocked ? dx * 0.25 : dx);
    };

    const onPointerUp = (e) => {
        const g = gesture.current;
        if (!g || g.id !== e.pointerId) return;
        gesture.current = null;
        const swipe = x.get() + g.velocity * 0.15;
        if (swipe < -SWIPE && canNext) {
            onStep(1); // the exit variant flies it off from where it is
            return;
        }
        if (swipe > SWIPE && canPrev) onStep(-1); // it moves one place back in the stack
        // Motion only animates values whose target changed, and x's target is still 0
        // (it was moved by hand), so bring it back explicitly
        animate(x, 0, cardSpring);
    };

    return enabled
        ? { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }
        : {};
};

const Flashcard = ({ card, position, count, depth, dir, kind, style, onStep }) => {
    const front = depth === 0;
    const x = useMotionValue(0);
    const rotate = useTransform(x, [-320, 0, 320], [-14, 0, 14]);
    const swipe = useSwipe(x, { enabled: front, canNext: position < count - 1, canPrev: position > 0, onStep });

    return (
        <motion.div
            className={`absolute inset-0 select-none will-change-transform ${front ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""}`}
            style={{ x, rotate, transformOrigin: "50% 100%" }}
            custom={{ dir, depth }}
            variants={cardVariants}
            initial="enter"
            animate="place"
            exit="exit"
            {...swipe}
            inert={!front || undefined}
            aria-hidden={!front || undefined}
        >
            <div className={`flex h-full flex-col rounded-3xl border border-gray-200 bg-gradient-to-br ${style.card} p-5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.3)] sm:p-6`}>
                <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-2 text-sm font-bold text-white shadow-sm ${style.dot}`}>
                            {kind.noun === "version" ? String.fromCharCode(65 + position) : position + 1}
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                {kind.cardLabel(position)} <span className="font-medium normal-case tracking-normal">of {count}</span>
                            </p>
                            {card.title && <p className="truncate font-semibold text-gray-900">{card.title}</p>}
                        </div>
                    </div>
                    <CopyButton text={card.prompt} title={`${kind.cardLabel(position)} copied`} className="shrink-0" />
                </div>
                <p className="mt-4 min-h-0 flex-1 overflow-y-auto whitespace-pre-line break-words pr-1 text-[15px] leading-relaxed text-gray-700">
                    {card.prompt}
                </p>
            </div>
        </motion.div>
    );
};

const ArrowButton = ({ label, onClick, disabled, children }) => (
    <motion.button
        type="button"
        aria-label={label}
        onClick={onClick}
        disabled={disabled}
        whileTap={disabled ? undefined : { scale: 0.9 }}
        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:border-gray-900 hover:bg-gray-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-gray-200 disabled:hover:bg-white disabled:hover:text-gray-700"
    >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            {children}
        </svg>
    </motion.button>
);

// The cards and their controls. The current card lives in this component's state, so
// flipping re-renders only the deck, not the dialog panel: the panel is a Motion layout
// node, and every re-render of one makes Motion re-measure it (a reflow of the page).
const Deck = ({ cards, kind, style }) => {
    const count = cards.length;
    const [[index, dir], setPosition] = useState([0, 0]);
    const step = useCallback((delta) => setPosition((prev) => {
        const target = prev[0] + delta;
        return target < 0 || target >= count ? prev : [target, delta > 0 ? 1 : -1];
    }), [count]);
    const goTo = (target) => setPosition((prev) => (target === prev[0] ? prev : [target, target > prev[0] ? 1 : -1]));
    const atEnd = index === count - 1;

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "ArrowRight") step(1);
            else if (e.key === "ArrowLeft") step(-1);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [step]);

    return (
        <>
            <div className="relative mx-auto mt-7 h-[min(46vh,22rem)] w-full max-w-xl shrink-0" style={{ marginBottom: (VISIBLE - 1) * OFFSET }}>
                <AnimatePresence custom={{ dir }}>
                    {cards
                        .slice(index, index + VISIBLE)
                        .map((card, depth) => (
                            <Flashcard
                                key={card._id ?? card.key}
                                card={card}
                                position={index + depth}
                                count={count}
                                depth={depth}
                                dir={dir}
                                kind={kind}
                                style={style}
                                onStep={step}
                            />
                        ))
                        .reverse() /* front card last, so it is drawn on top */}
                </AnimatePresence>
            </div>
            <p className="sr-only" aria-live="polite">{kind.cardLabel(index)} of {count}</p>

            <div className="mt-6 flex items-center justify-between gap-4">
                <ArrowButton label={`Previous ${kind.noun}`} onClick={() => step(-1)} disabled={index === 0}>
                    <path d="M19 12H5M11 6l-6 6 6 6" />
                </ArrowButton>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {cards.map((card, i) => (
                        <button
                            key={card._id ?? card.key}
                            type="button"
                            aria-label={`Go to ${kind.cardLabel(i)}`}
                            aria-current={i === index ? "step" : undefined}
                            onClick={() => goTo(i)}
                            className="group/dot flex h-6 cursor-pointer items-center"
                        >
                            <span
                                className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${i === index ? `w-6 ${style.dot}` : i < index ? "w-2 bg-gray-400" : "w-2 bg-gray-200 group-hover/dot:bg-gray-300"}`}
                            />
                        </button>
                    ))}
                </div>

                {atEnd && count > 1 ? (
                    <ArrowButton label="Back to the first card" onClick={() => goTo(0)}>
                        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                        <path d="M3 3v5h5" />
                    </ArrowButton>
                ) : (
                    <ArrowButton label={`Next ${kind.noun}`} onClick={() => step(1)} disabled={atEnd}>
                        <path d="M5 12h14M13 6l6 6-6 6" />
                    </ArrowButton>
                )}
            </div>
        </>
    );
};

const PANEL_RADIUS = 28;

// Four blurred strips around the panel. Top and bottom span the full width and reach
// PANEL_RADIUS into the panel's box, so its rounded corners still show blur (only the
// header and footer are there, nothing moves). The side strips end at the panel's
// edge; the cards are clipped 3px inside it (see the dialog body), so a flipped card
// never touches a strip, which would re-blur it on every frame.
const stripsAround = ({ top, left, right, bottom }) => {
    const r = PANEL_RADIUS;
    const middleTop = Math.floor(top + r);
    const middleHeight = Math.ceil(bottom - r) - middleTop;
    return [
        { top: 0, left: 0, right: 0, height: Math.ceil(top + r) },
        { top: Math.floor(bottom - r), left: 0, right: 0, bottom: 0 },
        { top: middleTop, left: 0, width: Math.ceil(left), height: middleHeight },
        { top: middleTop, left: Math.floor(right), right: 0, height: middleHeight },
    ];
};

// Dimmed, blurred backdrop. A backdrop-filter is recomputed on every frame in which
// anything on top of it moves; a full-screen one re-blurred the page on every frame of
// a card flip (~45 fps on an iGPU instead of 60). So the blur never sits under moving
// content:
//  - while the panel grows out of its stack, only a tint (cheap) fades in;
//  - once it is in place, the blur fades in as strips around the panel. The panel is
//    opaque, so this looks like a full-screen blur, but the flipping cards never
//    touch a blurred area;
//  - on close, the strips fade out while the panel shrinks back.
// Own state, so measuring never re-renders the panel (a Motion layout node).
const Backdrop = ({ panelRef, settleRef, onClose }) => {
    const isPresent = useIsPresent();
    const [rect, setRect] = useState(null);

    useEffect(() => {
        let settled = false;
        const measure = () => {
            const box = panelRef.current?.getBoundingClientRect();
            if (box) setRect({ top: box.top, left: box.left, right: box.right, bottom: box.bottom });
        };
        const settle = () => {
            if (settled) return;
            settled = true;
            measure();
        };
        settleRef.current = settle; // called when the panel's layout animation completes
        const fallback = setTimeout(settle, 900); // e.g. no stack to grow from

        const onResize = () => settled && measure();
        const observer = new ResizeObserver(onResize);
        if (panelRef.current) observer.observe(panelRef.current);
        window.addEventListener("resize", onResize);
        return () => {
            settleRef.current = null;
            clearTimeout(fallback);
            observer.disconnect();
            window.removeEventListener("resize", onResize);
        };
    }, [panelRef, settleRef]);

    return (
        <>
            <motion.div
                aria-hidden="true"
                className="fixed inset-0 bg-gray-950/35"
                onClick={onClose}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
            />
            {/* only opacity animates (compositor only); the blur radius stays fixed */}
            {rect && stripsAround(rect).map((strip, i) => (
                <motion.div
                    key={i}
                    aria-hidden="true"
                    onClick={onClose}
                    className="fixed backdrop-blur-md"
                    style={strip}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isPresent ? 1 : 0 }}
                    transition={{ duration: isPresent ? 0.22 : 0.12, ease: "easeOut" }}
                />
            ))}
        </>
    );
};

const focusables = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

const ViewerDialog = ({ collection, onClose, onDeleted, onTagClick, preview }) => {
    const titleId = useId();
    const panelRef = useRef(null);
    const settleRef = useRef(null); // Backdrop: "the panel is in place"
    const closeRef = useRef(null);
    const router = useRouter();
    const { data: session } = useSession();
    const { toast } = useToast();

    const cards = collection.cards;
    const count = cards.length;
    const kind = kindOf(collection.kind);
    const style = kindStyle(collection.kind);
    const isOwner = !preview && !!session?.user?.id && session.user.id === String(collection.creator?._id ?? collection.creator);

    // lock page scroll, move focus into the dialog, give it back on close.
    // `overflow: hidden` on <html> (padding keeps the width when the scrollbar goes).
    // Measured: the blur strips composite faster over a non-scrolling root than with
    // the page left scrollable (wheel blocking) or a scrollable overlay.
    useEffect(() => {
        const previous = document.activeElement;
        closeRef.current?.focus({ preventScroll: true });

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

    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    // keep Tab inside the dialog
    const trapFocus = (e) => {
        if (e.key !== "Tab") return;
        const items = [...panelRef.current.querySelectorAll(focusables)].filter((el) => !el.closest("[inert]"));
        if (!items.length) return;
        const first = items[0];
        const last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    };

    const openProfile = () => {
        const id = String(collection.creator?._id ?? "");
        if (!id || preview) return;
        router.push(session?.user?.id === id ? "/profile" : `/profile/${id}`);
        onClose();
    };

    const handleDelete = async () => {
        if (!confirm(`Delete “${collection.title}”? This can’t be undone.`)) return;
        try {
            const res = await fetch(`/api/collections/${collection._id}`, { method: "DELETE" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            toast({ variant: "info", title: "Collection deleted", icon: <DeckIcon className="h-4 w-4" /> });
            onClose();
            onDeleted?.(collection._id);
        } catch (error) {
            console.error(error);
            toast({ variant: "error", title: "Couldn’t delete the collection", description: "Please try again." });
        }
    };

    const allText = cards
        .map((card, i) => `${kind.cardLabel(i)}${card.title ? `: ${card.title}` : ""}\n${card.prompt}`)
        .join("\n\n---\n\n");

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6">
            <Backdrop panelRef={panelRef} settleRef={settleRef} onClose={onClose} />

            {/* grows out of the stack that was clicked (shared layoutId) and shrinks back into it */}
            <motion.div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onKeyDown={trapFocus}
                layoutId={layoutIdFor(collection)}
                onLayoutAnimationComplete={() => settleRef.current?.()}
                style={{ borderRadius: PANEL_RADIUS }}
                className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden sm:max-h-[calc(100dvh-3rem)] bg-white shadow-2xl ring-1 ring-black/5 will-change-transform"
                transition={panelSpring}
                exit={{ opacity: 0, transition: { duration: 0.18 } }}
            >
                <motion.div
                    // clip-path: flipped cards disappear 3px inside the panel's edge, so they
                    // never overlap the blur strips beside it (see stripsAround)
                    className="flex min-h-0 flex-col overflow-y-auto overflow-x-hidden p-5 [clip-path:inset(0_3px)] sm:p-8"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { delay: 0.06, duration: 0.18 } }}
                    exit={{ opacity: 0, transition: { duration: 0.08 } }}
                >
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${style.chip}`}>
                                    <DeckIcon className="h-3.5 w-3.5" />
                                    {kind.label} &middot; {count} {kind.noun}s
                                </span>
                                {collection.visibility === "private" && <PrivateBadge />}

                            </div>
                            <h2 id={titleId} className="mt-3 text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{collection.title}</h2>
                            {collection.description && <p className="mt-2 text-sm text-gray-500">{collection.description}</p>}
                            <CollectionTags
                                tagKeys={collection.tagKeys ?? parseTagKeys(collection.tag)}
                                // a tag closes the deck and filters the list it came from
                                onTagClick={onTagClick && !preview ? (key) => { onClose(); onTagClick(key); } : undefined}
                                className="mt-3"
                            />
                            <button
                                type="button"
                                onClick={openProfile}
                                className={`mt-3 flex items-center gap-2 text-sm text-gray-600 ${preview ? "cursor-default" : "cursor-pointer hover:text-gray-900"}`}
                            >
                                <Image
                                    src={collection.creator?.image || "/assets/images/placeholder.jpeg"}
                                    alt=""
                                    width={24}
                                    height={24}
                                    className="rounded-full"
                                />
                                {collection.creator?.username}
                            </button>
                        </div>
                        <motion.button
                            ref={closeRef}
                            type="button"
                            aria-label="Close"
                            onClick={onClose}
                            whileTap={{ scale: 0.9 }}
                            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-900 hover:text-white"
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4">
                                <path d="M18 6 6 18M6 6l12 12" />
                            </svg>
                        </motion.button>
                    </div>

                    <Deck cards={cards} kind={kind} style={style} />

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
                        <p className="hidden text-xs text-gray-400 sm:block">
                            Swipe the card or press <kbd className="rounded border border-gray-200 px-1 font-sans">&larr;</kbd>{" "}
                            <kbd className="rounded border border-gray-200 px-1 font-sans">&rarr;</kbd> &middot;{" "}
                            <kbd className="rounded border border-gray-200 px-1 font-sans">Esc</kbd> to close
                        </p>
                        <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-between">
                            {!preview && (
                                <>
                                    <StarButton promptId={collection._id} starCount={collection.starCount ?? 0} target="collection" />
                                    <SaveButton promptId={collection._id} target="collection" />
                                </>
                            )}
                            {isOwner && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => router.push(`/update-collection?id=${collection._id}`)}
                                        className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleDelete}
                                        className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                                    >
                                        Delete
                                    </button>
                                </>
                            )}
                            <CopyButton
                                text={allText}
                                title={`All ${count} ${kind.noun}s copied`}
                                label={`Copy all ${count}`}
                                dark
                            />
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </div>
    );
};

// Flashcard dialog for a collection. Rendered in a portal (page wrappers are
// transformed by template.jsx, which would offset a fixed element inside them).
// `collection` null = closed; the exit animation still plays.
const CollectionViewer = ({ collection, onClose, onDeleted, onTagClick, preview = false }) => {
    const isClient = useIsClient();
    if (!isClient) return null;

    return createPortal(
        <AnimatePresence>
            {collection && (
                <ViewerDialog
                    key={collection._id}
                    collection={collection}
                    onClose={onClose}
                    onDeleted={onDeleted}
                    onTagClick={onTagClick}
                    preview={preview}
                />
            )}
        </AnimatePresence>,
        document.body
    );
};

export default CollectionViewer
