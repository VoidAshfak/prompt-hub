"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import TagInput from "@/components/TagInput"
import PromptHelper from "@/components/PromptHelper"
import VisibilityToggle from "@/components/VisibilityToggle"
import { parseTagKeys } from "@/utils/tags"

const fieldVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
}

const formVariants = {
    hidden: { opacity: 0, y: 20 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.4, delay: 0.1, ease: "easeOut", when: "beforeChildren", staggerChildren: 0.08 },
    },
}

const Form = ({ type, post, setPost, submitting, handleSubmit, error }) => {
    const [validationError, setValidationError] = useState("");
    const message = validationError || error;

    const tagInputId = useId();

    const setField = (field, value) => {
        setPost((prev) => ({ ...prev, [field]: value }));
        if (validationError) setValidationError("");
    };
    const updateField = (field) => (e) => setField(field, e.target.value);

    const onSubmit = (e) => {
        // `required` lets whitespace-only values through, so check trimmed values too
        if (!post.prompt.trim() || !parseTagKeys(post.tag).length) {
            e.preventDefault();
            setValidationError("Please write a prompt and add at least one tag.");
            return;
        }
        handleSubmit(e);
    };

    const submitLabel = type === "Create" ? "Create" : "Save";
    const submittingLabel = type === "Create" ? "Creating..." : "Saving...";

    return (
        <section className="w-full max-w-full flex-start flex-col">
            <h1 className="head_text text-left">
                <span className="blue_gradient">{type} Prompt</span>
            </h1>
            <p className="desc text-left max-w-md">
                {type} and share amazing prompts with the world, and also let others discover and apply your creative prompts for their projects.
            </p>

            {/* form on the left, helper panel on the right (below on small screens) */}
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
                        Your AI Prompt
                        <span aria-hidden="true" className="text-xs font-normal text-gray-400 tabular-nums">
                            {post.prompt.length} characters
                        </span>
                    </span>
                    <textarea
                        name="prompt"
                        value={post.prompt}
                        onChange={updateField("prompt")}
                        placeholder="Write your prompt here..."
                        required
                        aria-invalid={!!validationError && !post.prompt.trim()}
                        className="form_textarea"
                    />
                </motion.label>

                <motion.div variants={fieldVariants} className="group block">
                    <label htmlFor={tagInputId} className="font-semibold text-base text-gray-700 transition-colors duration-200 group-focus-within:text-orange-600">
                        Tag {` `} <span className="font-normal text-gray-500">(#product, #webdevelopment, #idea)</span>
                    </label>
                    <TagInput
                        id={tagInputId}
                        value={post.tag}
                        onChange={(tag) => setField("tag", tag)}
                        placeholder="#tag"
                        invalid={!!validationError && !parseTagKeys(post.tag).length}
                    />
                </motion.div>

                <motion.div variants={fieldVariants}>
                    <VisibilityToggle
                        value={post.visibility}
                        onChange={(visibility) => setField("visibility", visibility)}
                    />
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
                    <Link href="/" className="text-gray-500 text-sm transition-colors hover:text-gray-800">
                        Cancel
                    </Link>

                    <motion.button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-1.5 text-sm bg-orange-500 rounded-full text-white cursor-pointer transition-colors hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
                        whileHover={submitting ? undefined : { scale: 1.05 }}
                        whileTap={submitting ? undefined : { scale: 0.95 }}
                    >
                        {submitting ? submittingLabel : submitLabel}
                    </motion.button>
                </motion.div>
            </motion.form>

            <PromptHelper
                post={post}
                onPromptChange={(prompt) => setField("prompt", prompt)}
                onTagChange={(tag) => setField("tag", tag)}
            />
            </div>
        </section>
    )
}

export default Form
