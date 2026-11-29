"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Form from "@/components/Form"
import { useToast } from "@/components/ToastProvider"

const CreatePrompt = () => {
    const [submitting, setSubmitting] = useState(false);
    const [post, setPost] = useState({ prompt: "", tag: "", visibility: "public" });
    const [error, setError] = useState("");

    const router = useRouter();
    const { toast } = useToast();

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
                    visibility: post.visibility,
                }),
            })
            if (res.ok) {
                toast({
                    title: post.visibility === "private" ? "Private prompt created" : "Prompt published",
                    description: post.visibility === "private"
                        ? "Only you can see it, on your profile."
                        : "It’s live in the feed. Stars will help it rank higher.",
                    action: { label: "View profile", onClick: () => router.push("/profile") },
                });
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