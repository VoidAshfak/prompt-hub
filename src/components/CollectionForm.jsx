"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { AnimatePresence, LayoutGroup, Reorder, motion, useDragControls } from "motion/react"
import TagInput from "@/components/TagInput"
import VisibilityToggle from "@/components/VisibilityToggle"
import CollectionStack, { DeckIcon, kindStyle } from "@/components/CollectionStack"
import CollectionViewer from "@/components/CollectionViewer"
import { COLLECTION_KINDS, COLLECTION_LIMITS, kindOf } from "@/utils/collectionInput"

let nextKey = 0;
export const newCard = (prompt = "", title = "") => ({ key: `card-${nextKey++}`, title, prompt });

// server collection -> form state (cards need a stable key for reordering)
export const toDraft = (collection) => ({
    title: collection.title ?? "",
    description: collection.description ?? "",
    kind: collection.kind ?? "workflow",
    tag: collection.tag ?? "",
    visibility: collection.visibility ?? "public",
    cards: (collection.cards ?? []).map((card) => ({ key: card._id ?? newCard().key, title: card.title ?? "", prompt: card.prompt })),
});

export const emptyDraft = () => ({
    title: "",
    description: "",
    kind: "workflow",
    tag: "",
    visibility: "public",
    cards: [newCard(), newCard()],
});

// form state -> request body
export const toPayload = (draft) => ({
    title: draft.title,
    description: draft.description,
    kind: draft.kind,
    tag: draft.tag,
    visibility: draft.visibility,
    cards: draft.cards.map(({ title, prompt }) => ({ title, prompt })).filter((card) => card.prompt.trim()),
});

const fieldVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

const formVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.1, ease: "easeOut", when: "beforeChildren", staggerChildren: 0.07 } },
};

const KIND_ICONS = {
    workflow: <path d="M4 6h10M4 12h16M4 18h7M17 3l3 3-3 3" />,
    versions: <path d="M6 3v12M18 9v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM6 9c0 4 12 2 12 6" />,
};

// Workflow / Versions segmented control (same look as VisibilityToggle)
const KindToggle = ({ value, onChange }) => {
    const name = useId();
    return (
        <fieldset>
            <legend className="font-semibold text-base text-gray-700">Type</legend>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="relative inline-flex rounded-full border border-gray-200 bg-white/70 p-1 shadow-sm">
                    {Object.entries(COLLECTION_KINDS).map(([key, kind]) => {
                        const selected = key === value;
                        return (
                            <label
                                key={key}
                                className={`relative flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-400 ${selected ? "text-white" : "text-gray-600 hover:text-gray-900"}`}
                            >
                                <input type="radio" name={name} value={key} checked={selected} onChange={() => onChange(key)} className="sr-only" />
                                {selected && (
                                    <motion.span
                                        layoutId={`${name}-pill`}
                                        aria-hidden="true"
                                        className={`absolute inset-0 rounded-full shadow ${kindStyle(key).dot}`}
                                        transition={{ type: "spring", stiffness: 500, damping: 36 }}
                                    />
                                )}
                                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="relative h-4 w-4">
                                    {KIND_ICONS[key]}
                                </svg>
                                <span className="relative">{kind.label}</span>
                            </label>
                        );
                    })}
                </div>
                <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                        key={value}
                        className="text-xs text-gray-500"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                    >
                        {kindOf(value).hint}
                    </motion.p>
                </AnimatePresence>
            </div>
        </fieldset>
    );
};

const IconButton = ({ label, onClick, disabled, children, className = "" }) => (
    <button
        type="button"
        aria-label={label}
        title={label}
        onClick={onClick}
        disabled={disabled}
        className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-800 disabled:pointer-events-none disabled:opacity-30 ${className}`}
    >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
            {children}
        </svg>
    </button>
);

const CardEditor = ({ card, index, total, kind, style, invalid, autoFocus, onChange, onRemove, onMove }) => {
    const controls = useDragControls();
    const textareaId = useId();

    return (
        <Reorder.Item
            value={card}
            dragListener={false}
            dragControls={controls}
            className="relative list-none rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
            whileDrag={{ scale: 1.02, boxShadow: "0 24px 48px -16px rgba(0,0,0,0.3)" }}
        >
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    aria-label="Drag to reorder"
                    title="Drag to reorder"
                    onPointerDown={(e) => controls.start(e)}
                    className="flex h-7 w-5 shrink-0 cursor-grab touch-none items-center justify-center text-gray-300 hover:text-gray-600 active:cursor-grabbing"
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                        <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
                        <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
                        <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
                    </svg>
                </button>
                <span className={`flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold text-white ${style.dot}`}>
                    {kind.noun === "version" ? String.fromCharCode(65 + index) : index + 1}
                </span>
                <label htmlFor={textareaId} className="shrink-0 text-xs font-semibold uppercase tracking-wide text-gray-400">
                    {kind.cardLabel(index)}
                </label>
                <input
                    value={card.title}
                    onChange={(e) => onChange({ ...card, title: e.target.value })}
                    maxLength={COLLECTION_LIMITS.cardTitle}
                    placeholder="Title (optional)"
                    aria-label={`${kind.cardLabel(index)} title`}
                    className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-1 text-sm font-medium text-gray-800 outline-none placeholder:font-normal placeholder:text-gray-300 focus:bg-gray-50"
                />
                <IconButton label="Move up" onClick={() => onMove(-1)} disabled={index === 0}>
                    <path d="m6 15 6-6 6 6" />
                </IconButton>
                <IconButton label="Move down" onClick={() => onMove(1)} disabled={index === total - 1}>
                    <path d="m6 9 6 6 6-6" />
                </IconButton>
                <IconButton label={`Remove ${kind.cardLabel(index)}`} onClick={onRemove} disabled={total <= 1} className="hover:bg-red-50 hover:text-red-600">
                    <path d="M18 6 6 18M6 6l12 12" />
                </IconButton>
            </div>
            <textarea
                id={textareaId}
                value={card.prompt}
                onChange={(e) => onChange({ ...card, prompt: e.target.value })}
                maxLength={COLLECTION_LIMITS.cardPrompt}
                placeholder={kind.noun === "version" ? "One way to phrase the prompt…" : "What should the AI do in this step?"}
                autoFocus={autoFocus}
                aria-invalid={invalid && !card.prompt.trim()}
                className="form_textarea !min-h-[110px]"
            />
        </Reorder.Item>
    );
};

// Pick one of your own prompts to add as a card.
const PromptPicker = ({ userId, onPick, onClose }) => {
    const [prompts, setPrompts] = useState(null);
    const [filter, setFilter] = useState("");
    const ref = useRef(null);

    useEffect(() => {
        const controller = new AbortController();
        fetch(`/api/users/${userId}/posts`, { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : []))
            .then(setPrompts)
            .catch((err) => err.name !== "AbortError" && setPrompts([]));
        return () => controller.abort();
    }, [userId]);

    useEffect(() => {
        const onDown = (e) => ref.current && !ref.current.contains(e.target) && onClose();
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("pointerdown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [onClose]);

    const needle = filter.trim().toLowerCase();
    const shown = (prompts ?? []).filter((p) => !needle || p.prompt.toLowerCase().includes(needle) || p.tag.toLowerCase().includes(needle));

    return (
        <motion.div
            ref={ref}
            className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:left-auto sm:w-[26rem]"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
        >
            <div className="border-b border-gray-100 p-3">
                <input
                    autoFocus
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    placeholder="Filter your prompts"
                    aria-label="Filter your prompts"
                    className="w-full rounded-lg bg-gray-50 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-400/40"
                />
            </div>
            <ul className="max-h-72 overflow-y-auto p-1.5">
                {prompts === null ? (
                    <li className="px-3 py-6 text-center text-sm text-gray-400">Loading&hellip;</li>
                ) : !shown.length ? (
                    <li className="px-3 py-6 text-center text-sm text-gray-400">
                        {prompts.length ? "No prompts match." : "You haven’t written any prompts yet."}
                    </li>
                ) : (
                    shown.map((p) => (
                        <li key={p._id}>
                            <button
                                type="button"
                                onClick={() => onPick(p)}
                                className="w-full cursor-pointer rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-orange-50"
                            >
                                <p className="line-clamp-2 text-sm text-gray-700">{p.prompt}</p>
                                <p className="mt-1 truncate text-xs blue_gradient">{p.tag}</p>
                            </button>
                        </li>
                    ))
                )}
            </ul>
        </motion.div>
    );
};

// Right column: the collection as it will look on the home page. Click it to try the deck.
const PreviewPanel = ({ draft, creator }) => {
    const groupId = useId();
    const [open, setOpen] = useState(false);
    const kind = kindOf(draft.kind);
    const filled = draft.cards.filter((card) => card.prompt.trim());
    const preview = {
        _id: "draft-preview",
        title: draft.title.trim() || "Untitled collection",
        description: draft.description.trim(),
        kind: draft.kind,
        tag: draft.tag,
        visibility: draft.visibility,
        creator,
        cards: filled.length
            ? filled
            : [newCardPreview(kind.cardLabel(0)), newCardPreview(kind.cardLabel(1))],
    };

    return (
        <aside className="flex flex-col gap-5 lg:sticky lg:top-6">
            <div className="rounded-xl border border-gray-200 bg-white/60 p-5 shadow-sm">
                <p className="flex items-center justify-between text-sm font-semibold text-gray-700">
                    Live preview
                    <span className="text-xs font-normal text-gray-400">click to try the deck</span>
                </p>
                <div className="mt-4">
                    <LayoutGroup id={groupId}>
                        <CollectionStack collection={preview} onOpen={() => setOpen(true)} preview />
                        <CollectionViewer collection={open ? preview : null} onClose={() => setOpen(false)} preview />
                    </LayoutGroup>
                </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white/60 p-5 text-sm text-gray-600 shadow-sm">
                <p className="font-semibold text-gray-700">Tips for a good {kind.label.toLowerCase()}</p>
                <ul className="mt-3 flex flex-col gap-2.5">
                    {(draft.kind === "versions"
                        ? [
                            "Keep the task the same; change one thing per version (tone, length, format).",
                            "Use card titles to say what differs: “Short”, “With examples”.",
                            "Put the version that works best first.",
                        ]
                        : [
                            "One job per card, in the order you run them.",
                            "Refer to the previous answer (“using the outline above…”).",
                            "Name each step so the deck reads like a checklist.",
                        ]
                    ).map((tip) => (
                        <li key={tip} className="flex gap-2">
                            <span aria-hidden="true" className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${kindStyle(draft.kind).dot}`} />
                            {tip}
                        </li>
                    ))}
                </ul>
            </div>
        </aside>
    );
};

const newCardPreview = (label) => ({ key: `placeholder-${label}`, title: "", prompt: `${label} goes here. Start typing on the left.` });

const CollectionForm = ({ type, draft, setDraft, submitting, handleSubmit, error }) => {
    const { data: session } = useSession();
    const [validationError, setValidationError] = useState("");
    const [picking, setPicking] = useState(false);
    const [focusKey, setFocusKey] = useState(null);
    const tagInputId = useId();
    const message = validationError || error;

    const kind = kindOf(draft.kind);
    const style = kindStyle(draft.kind);
    const filledCount = draft.cards.filter((card) => card.prompt.trim()).length;
    const full = draft.cards.length >= COLLECTION_LIMITS.maxCards;

    const setField = (field, value) => {
        setDraft((prev) => ({ ...prev, [field]: value }));
        if (validationError) setValidationError("");
    };
    const setCards = (update) => {
        setDraft((prev) => ({ ...prev, cards: update(prev.cards) }));
        if (validationError) setValidationError("");
    };

    const addCard = (prompt = "", title = "") => {
        if (full) return;
        const card = newCard(prompt, title);
        setFocusKey(prompt ? null : card.key);
        setCards((cards) => {
            // fill an empty card first instead of adding below it
            const emptyIndex = prompt ? cards.findIndex((c) => !c.prompt.trim()) : -1;
            if (emptyIndex === -1) return [...cards, card];
            return cards.map((c, i) => (i === emptyIndex ? { ...c, prompt, title: c.title || title } : c));
        });
    };

    const moveCard = (index, delta) => setCards((cards) => {
        const target = index + delta;
        if (target < 0 || target >= cards.length) return cards;
        const next = [...cards];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
    });

    const onSubmit = (e) => {
        e.preventDefault();
        if (!draft.title.trim()) return setValidationError("Give the collection a title.");
        if (filledCount < COLLECTION_LIMITS.minCards) {
            return setValidationError(`Add at least ${COLLECTION_LIMITS.minCards} ${kind.noun}s with a prompt.`);
        }
        handleSubmit(toPayload(draft));
    };

    const creator = { username: session?.user?.name?.replace(" ", "").toLowerCase() ?? "you", image: session?.user?.image };

    return (
        <section className="w-full max-w-full flex-start flex-col">
            <h1 className="head_text text-left">
                <span className="blue_gradient">{type} Collection</span>
            </h1>
            <p className="desc text-left max-w-xl">
                Bundle prompts into a deck: the steps of a longer workflow, or several versions of one prompt to compare. Others flip through it like flashcards.
            </p>

            <div className="mt-10 grid w-full items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:gap-12">
                <motion.form
                    onSubmit={onSubmit}
                    noValidate
                    className="w-full flex flex-col gap-7 glassmorphism"
                    variants={formVariants}
                    initial="hidden"
                    animate="show"
                >
                    <motion.label variants={fieldVariants} className="group block">
                        <span className="flex items-baseline justify-between font-semibold text-base text-gray-700 transition-colors duration-200 group-focus-within:text-orange-600">
                            Title
                            <span aria-hidden="true" className="text-xs font-normal text-gray-400 tabular-nums">
                                {draft.title.length}/{COLLECTION_LIMITS.title}
                            </span>
                        </span>
                        <input
                            value={draft.title}
                            onChange={(e) => setField("title", e.target.value)}
                            maxLength={COLLECTION_LIMITS.title}
                            placeholder="e.g. Blog post from idea to publish"
                            aria-invalid={!!validationError && !draft.title.trim()}
                            className="form_input"
                        />
                    </motion.label>

                    <motion.label variants={fieldVariants} className="group block">
                        <span className="font-semibold text-base text-gray-700 transition-colors duration-200 group-focus-within:text-orange-600">
                            Description <span className="font-normal text-gray-500">(optional)</span>
                        </span>
                        <textarea
                            value={draft.description}
                            onChange={(e) => setField("description", e.target.value)}
                            maxLength={COLLECTION_LIMITS.description}
                            placeholder="What is this deck for? When should someone use it?"
                            className="form_textarea !min-h-[80px]"
                        />
                    </motion.label>

                    <motion.div variants={fieldVariants}>
                        <KindToggle value={draft.kind} onChange={(value) => setField("kind", value)} />
                    </motion.div>

                    <motion.div variants={fieldVariants}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="font-semibold text-base text-gray-700">
                                Cards{" "}
                                <span className="font-normal text-gray-500 tabular-nums">
                                    ({filledCount}/{COLLECTION_LIMITS.maxCards})
                                </span>
                            </p>
                            <div className="relative flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setPicking((open) => !open)}
                                    disabled={full || !session?.user?.id}
                                    aria-expanded={picking}
                                    className="flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:border-gray-300 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <DeckIcon className="h-3.5 w-3.5" />
                                    From my prompts
                                </button>
                                <AnimatePresence>
                                    {picking && session?.user?.id && (
                                        <PromptPicker
                                            userId={session.user.id}
                                            onClose={() => setPicking(false)}
                                            onPick={(p) => {
                                                addCard(p.prompt);
                                                setPicking(false);
                                            }}
                                        />
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        <Reorder.Group axis="y" values={draft.cards} onReorder={(cards) => setCards(() => cards)} className="mt-3 flex flex-col gap-3">
                            <AnimatePresence initial={false}>
                                {draft.cards.map((card, index) => (
                                    <CardEditor
                                        key={card.key}
                                        card={card}
                                        index={index}
                                        total={draft.cards.length}
                                        kind={kind}
                                        style={style}
                                        invalid={!!validationError}
                                        autoFocus={card.key === focusKey}
                                        onChange={(next) => setCards((cards) => cards.map((c) => (c.key === card.key ? next : c)))}
                                        onRemove={() => setCards((cards) => cards.filter((c) => c.key !== card.key))}
                                        onMove={(delta) => moveCard(index, delta)}
                                    />
                                ))}
                            </AnimatePresence>
                        </Reorder.Group>

                        <motion.button
                            type="button"
                            onClick={() => addCard()}
                            disabled={full}
                            whileTap={full ? undefined : { scale: 0.98 }}
                            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-gray-200 py-3 text-sm font-semibold text-gray-500 transition-colors hover:border-orange-300 hover:bg-orange-50/50 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="h-4 w-4">
                                <path d="M12 5v14M5 12h14" />
                            </svg>
                            {full ? `Up to ${COLLECTION_LIMITS.maxCards} cards` : `Add ${kind.noun}`}
                        </motion.button>
                    </motion.div>

                    <motion.div variants={fieldVariants} className="group block">
                        <label htmlFor={tagInputId} className="font-semibold text-base text-gray-700 transition-colors duration-200 group-focus-within:text-orange-600">
                            Tags <span className="font-normal text-gray-500">(optional)</span>
                        </label>
                        <TagInput id={tagInputId} value={draft.tag} onChange={(tag) => setField("tag", tag)} placeholder="#writing, #seo" />
                    </motion.div>

                    <motion.div variants={fieldVariants}>
                        <VisibilityToggle value={draft.visibility} onChange={(value) => setField("visibility", value)} />
                    </motion.div>

                    <AnimatePresence>
                        {message && (
                            <motion.p
                                key="form-error"
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                                initial={{ opacity: 0, height: 0, marginTop: -28 }}
                                animate={{ opacity: 1, height: "auto", marginTop: 0, x: [0, -6, 6, -4, 4, 0] }}
                                exit={{ opacity: 0, height: 0, marginTop: -28 }}
                                transition={{ duration: 0.3 }}
                            >
                                {message}
                            </motion.p>
                        )}
                    </AnimatePresence>

                    <motion.div variants={fieldVariants} className="flex-end mx-3 mb-5 gap-4">
                        <Link href={type === "Create" ? "/" : "/profile"} className="text-gray-500 text-sm transition-colors hover:text-gray-800">
                            Cancel
                        </Link>
                        <motion.button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-1.5 text-sm bg-orange-500 rounded-full text-white cursor-pointer transition-colors hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
                            whileHover={submitting ? undefined : { scale: 1.05 }}
                            whileTap={submitting ? undefined : { scale: 0.95 }}
                        >
                            {submitting ? (type === "Create" ? "Creating..." : "Saving...") : type === "Create" ? "Create" : "Save"}
                        </motion.button>
                    </motion.div>
                </motion.form>

                <PreviewPanel draft={draft} creator={creator} />
            </div>
        </section>
    );
};

export default CollectionForm
