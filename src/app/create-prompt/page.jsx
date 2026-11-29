"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Form from "@/components/Form"

const CreatePrompt = () => {
    const [submitting, setSubmitting] = useState(false);
    const [post, setPost] = useState({ prompt: "", tag: "" });
    const [error, setError] = useState("");

    const router = useRouter();

    const createPrompt = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        try {
            const res = await fetch("/api/prompt/new", {
                method: "POST",
                body: JSON.stringify({
                    prompt: post.prompt,
                    tag: post.tag,
                }),
            })
            if (res.ok) {
                router.push("/");
            } else if (res.status === 401) {
                setError("Please sign in first.");
            } else {
                setError("Failed to create prompt.");
            }
        } catch (error) {
            console.error(error);
            setError("Network error. Please try again.");
        } finally {
            setSubmitting(false);
        }

    }

    return (
        <div>
            <Form
                type="Create"
                post={post}
                setPost={setPost}
                submitting={submitting}
                error={error}
                handleSubmit={createPrompt}
            />
        </div>
    )
}

export default CreatePrompt