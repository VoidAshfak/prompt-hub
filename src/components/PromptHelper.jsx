"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useSession } from "next-auth/react"
import { AnimatePresence, motion } from "motion/react"
import { cleanTagText, parseTagKeys, toTagKey } from "@/utils/tags"
import PrivateBadge from "@/components/PrivateBadge"

// Side panel for the create/edit form: live preview, a quality checklist,
// starter templates and popular tags. Everything updates as the user types.

const CHECKS = [
    {
        label: "Clear task",
        hint: "Say what the AI should do (20+ characters).",
        test: ({ prompt }) => prompt.trim().length >= 20,
    },
    {
        label: "Role or audience",
        hint: "e.g. “Act as a recruiter” or “for a beginner”.",
        test: ({ prompt }) => /\b(act as|you are|as an? \w+|for (an?|my|our) \w+|audience|beginners?|experts?)\b/i.test(prompt),
    },
    {
        label: "Output format",
        hint: "Ask for a list, table, steps, length or tone.",
        test: ({ prompt }) => /\b(list|table|bullets?|steps?|words|sentences?|paragraphs?|json|markdown|format|tone|style|summary|examples?)\b/i.test(prompt),
    },
    {
        label: "Tagged",
        hint: "Add a tag so people can find it.",
        test: ({ tagKeys }) => tagKeys.length > 0,
    },
];

const TEMPLATES = [
    {
        title: "Explain simply",
        tag: "#learning",
        prompt: "Act as a patient teacher. Explain [topic] to a complete beginner in 5 short bullet points, then give one real-world example.",
    },
    {
        title: "Rewrite the tone",
        tag: "#writing",
        prompt: "Rewrite the text below in a [friendly / professional] tone. Keep it under [100] words and keep every key fact.\n\nText: [paste here]",
    },
    {
        title: "Brainstorm ideas",
        tag: "#ideas",
        prompt: "You are a creative strategist. Give me 10 ideas for [goal] aimed at [audience]. Return them as a table with the columns: Idea, Why it works, First step.",
    },
];

const panelVariants = {
    hidden: { opacity: 0, x: 24 },
    show: {
        opacity: 1,
        x: 0,
        transition: { duration: 0.45, delay: 0.2, ease: "easeOut", when: "beforeChildren", staggerChildren: 0.08 },
    },
};

const blockVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

const SectionTitle = ({ children, aside }) => (
    <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">{children}</h2>
        {aside}
    </div>
);

const CheckIcon = ({ done }) => (
    <span
        className={`relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 ${done ? "border-green-500 bg-green-500" : "border-gray-300 bg-white"}`}
    >
        <AnimatePresence initial={false}>
            {done && (
                <motion.svg
                    key="tick"
                    viewBox="0 0 24 24"
                    className="h-3 w-3 text-white"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 24 }}
                >
                    <motion.path
                        d="M20 6 9 17l-5-5"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                    />
                </motion.svg>
            )}
        </AnimatePresence>
    </span>
);

const PromptHelper = ({ post, onPromptChange, onTagChange }) => {
    const { data: session } = useSession();
    const [popularTags, setPopularTags] = useState([]);

    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/tags?limit=10", { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : []))
            .then(setPopularTags)
            .catch(() => {}); // the panel works without popular tags
        return () => controller.abort();
    }, []);

    const tagKeys = parseTagKeys(post.tag);
    const results = CHECKS.map((check) => check.test({ prompt: post.prompt, tagKeys }));
    const passed = results.filter(Boolean).length;
    const allPassed = passed === CHECKS.length;
    const tagText = cleanTagText(post.tag);

    const addTag = (tag) => {
        if (tagKeys.includes(toTagKey(tag))) return;
        onTagChange(tagText ? `${tagText}, ${tag}` : tag);
    };

    const applyTemplate = (template) => {
        onPromptChange(template.prompt);
        if (!tagKeys.length) onTagChange(template.tag);
    };

    return (
        <motion.aside
            aria-label="Prompt helper"
            className="flex w-full flex-col gap-5 lg:sticky lg:top-6"
            variants={panelVariants}
            initial="hidden"
            animate="show"
        >
            {/* Live preview */}
            <motion.div variants={blockVariants}>
                <SectionTitle
                    aside={
                        <span className="flex items-center gap-1.5 text-xs text-gray-400">
                            <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60 motion-reduce:animate-none" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
                            </span>
                            Live
                        </span>
                    }
                >
                    Preview
                </SectionTitle>
                <div className="rounded-xl border border-gray-200 bg-white/60 p-5 shadow-sm backdrop-blur-lg">
                    <div className="flex items-center gap-3">
                        <Image
                            src={session?.user?.image || "/assets/images/placeholder.jpeg"}
                            alt=""
                            width={36}
                            height={36}
                            className="rounded-full object-contain"
                        />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-900">{session?.user?.name || "You"}</p>
                            <p className="truncate text-xs text-gray-500">{session?.user?.email || "your@email.com"}</p>
                        </div>
                    </div>
                    <motion.p
                        layout="position"
                        className={`my-4 line-clamp-6 whitespace-pre-wrap break-words text-sm ${post.prompt.trim() ? "text-gray-700" : "italic text-gray-400"}`}
                    >
                        {post.prompt.trim() || "Your prompt will appear here as you type…"}
                    </motion.p>
                    <div className="flex items-center justify-between gap-3">
                        <p className={`text-sm ${tagText ? "blue_gradient" : "italic text-gray-400"}`}>
                            {tagText || "#tags"}
                        </p>
                        <AnimatePresence>
                            {post.visibility === "private" && (
                                <motion.span
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                >
                                    <PrivateBadge />
                                </motion.span>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </motion.div>

            {/* Checklist */}
            <motion.div variants={blockVariants} className="glassmorphism">
                <SectionTitle
                    aside={
                        <span className={`text-xs font-medium tabular-nums transition-colors ${allPassed ? "text-green-600" : "text-gray-400"}`}>
                            {passed}/{CHECKS.length}
                        </span>
                    }
                >
                    Great prompts have
                </SectionTitle>
                <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-gray-200/80">
                    <motion.div
                        className={`h-full rounded-full ${allPassed ? "bg-green-500" : "bg-gradient-to-r from-amber-400 to-orange-500"}`}
                        initial={false}
                        animate={{ width: `${(passed / CHECKS.length) * 100}%` }}
                        transition={{ type: "spring", stiffness: 200, damping: 26 }}
                    />
                </div>
                <ul className="flex flex-col gap-3">
                    {CHECKS.map((check, i) => (
                        <li key={check.label} className="flex items-start gap-3">
                            <CheckIcon done={results[i]} />
                            <div className="min-w-0">
                                <p className={`text-sm font-medium transition-colors ${results[i] ? "text-gray-900" : "text-gray-600"}`}>
                                    {check.label}
                                    <span className="sr-only">{results[i] ? " (done)" : " (not yet)"}</span>
                                </p>
                                <p className="text-xs text-gray-500">{check.hint}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </motion.div>

            {/* Starter templates, only while the prompt is empty */}
            <AnimatePresence initial={false}>
                {!post.prompt.trim() && (
                    <motion.div
                        key="templates"
                        variants={blockVariants}
                        exit={{ opacity: 0, height: 0, marginTop: -20, transition: { duration: 0.25 } }}
                        className="overflow-hidden"
                    >
                        <SectionTitle>Need a start?</SectionTitle>
                        <div className="flex flex-col gap-2">
                            {TEMPLATES.map((template) => (
                                <motion.button
                                    key={template.title}
                                    type="button"
                                    onClick={() => applyTemplate(template)}
                                    className="group/template flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white/60 px-4 py-3 text-left backdrop-blur transition-colors hover:border-orange-300 hover:bg-white"
                                    whileHover={{ x: 3 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    <span className="min-w-0">
                                        <span className="block text-sm font-medium text-gray-800">{template.title}</span>
                                        <span className="block truncate text-xs text-gray-500">{template.prompt}</span>
                                    </span>
                                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-gray-300 transition-colors group-hover/template:text-orange-500">
                                        <path d="M5 12h14M13 6l6 6-6 6" />
                                    </svg>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Popular tags */}
            {popularTags.length > 0 && (
                <motion.div variants={blockVariants}>
                    <SectionTitle>Popular tags</SectionTitle>
                    <div className="flex flex-wrap gap-2">
                        {popularTags.map(({ tag, count }, i) => {
                            const added = tagKeys.includes(toTagKey(tag));
                            return (
                                <motion.button
                                    key={tag}
                                    type="button"
                                    onClick={() => addTag(tag)}
                                    disabled={added}
                                    aria-pressed={added}
                                    title={added ? "Already added" : `Add ${tag}`}
                                    className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:cursor-default ${added ? "border-orange-300 bg-orange-50 text-orange-700" : "border-gray-200 bg-white/70 text-gray-700 hover:border-gray-300 hover:bg-white"}`}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1, transition: { delay: 0.3 + i * 0.03 } }}
                                    whileHover={added ? undefined : { y: -2 }}
                                    whileTap={added ? undefined : { scale: 0.92 }}
                                >
                                    {tag}
                                    <span className={`tabular-nums ${added ? "text-orange-400" : "text-gray-400"}`}>{count}</span>
                                </motion.button>
                            );
                        })}
                    </div>
                </motion.div>
            )}
        </motion.aside>
    );
};

export default PromptHelper
