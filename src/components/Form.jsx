"use client"

import Link from "next/link"
import { motion } from "motion/react"
const Form = ({ type, post, setPost, submitting, handleSubmit }) => {
    return (
        <section className="w-full max-w-full flex-start flex-col">
            <h1 className="head_text text-left">
                <span className="blue_gradient">{type} Post</span>
            </h1>
            <p className="desc text-left max-w-md">
                {type} and share amazing prompts with the world, and also let others discover and apply your creative prompts for their projects.
            </p>

            <motion.form
                onSubmit={handleSubmit}
                className="mt-10 w-full max-w-2xl flex flex-col gap-7 glassmorphism"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
            >
                <label>
                    <span className="font-semibold text-base text-gray-700">
                        Your AI Prompt
                    </span>
                    <textarea
                        value={post.prompt}
                        onChange={(e) => setPost({ ...post, prompt: e.target.value })}
                        placeholder="Write your prompt here..."
                        required
                        className="form_textarea"
                    >

                    </textarea>
                </label>
                <label>
                    <span className="font-semibold text-base text-gray-700">
                        Tag {` `} <span className="font-normal">(#product, #webdevelopment, #idea)</span>
                    </span>
                    <input
                        value={post.tag}
                        onChange={(e) => setPost({ ...post, tag: e.target.value })}
                        placeholder="#tag"
                        required
                        className="form_input"
                    >

                    </input>
                </label>

                <div className="flex-end mx-3 mb-5 gap-4">
                    <Link href="/" className="text-gray-500 text-sm">
                        Cancel
                    </Link>

                    <motion.button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-1.5 text-sm bg-orange-500 rounded-full text-white cursor-pointer disabled:opacity-60"
                        whileHover={submitting ? undefined : { scale: 1.05 }}
                        whileTap={submitting ? undefined : { scale: 0.95 }}
                    >
                        {submitting ? `${type}...` : type}
                    </motion.button>
                </div>
            </motion.form>
        </section>
    )
}

export default Form