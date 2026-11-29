"use client"

import MasonryGrid from "./MasonryGrid"
import PromptCard from "./PromptCard"

const PromptCardList = ({ data, handleTagClick }) => {

    return (
        <div className="mt-10">
            <MasonryGrid>
                {data?.map((post, index) => (
                    <PromptCard
                        key={post._id}
                        index={index % 24 /* stagger restarts for each loaded page */}
                        post={post}
                        handleTagClick={handleTagClick}
                    />
                ))}
            </MasonryGrid>
        </div>
    )
}

export default PromptCardList
