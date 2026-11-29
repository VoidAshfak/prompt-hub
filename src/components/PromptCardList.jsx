"use client"

import { AnimatePresence } from "motion/react"
import PromptCard from "./PromptCard"

const PromptCardList = ({ data, handleTagClick }) => {

    return (
        <div className="mt-16 prompt_layout">
            <AnimatePresence>
                {data?.map((post, index) => (
                    <PromptCard
                        key={post._id}
                        index={index}
                        post={post}
                        handleTagClick={handleTagClick}
                    />
                ))}
            </AnimatePresence>
        </div>
    )
}

export default PromptCardList
