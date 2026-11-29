"use client"

import MasonryGrid from "@/components/MasonryGrid";
import PromptCard from "@/components/PromptCard";

const Profile = ({name, desc, data, handleEdit, handleDelete}) => {
  return (
    <section className="w-full">
        <h1 className="head_text text-left">
            <span className="blue_gradient">{name} Profile</span>
        </h1>
        <p className="desc text-left">
            {desc}
        </p>

        <div className="mt-10">
            <MasonryGrid>
                {data?.map((post, index) => (
                    <PromptCard
                    key={post._id}
                    index={index}
                    post={post}
                    handleEdit={handleEdit && (() => handleEdit(post))}
                    handleDelete={handleDelete && (() => handleDelete(post))}
                    />
                ))}
            </MasonryGrid>
        </div>

    </section>
  )
}

export default Profile
