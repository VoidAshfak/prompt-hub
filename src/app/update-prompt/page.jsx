"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Form from "@/components/Form"
import { useToast } from "@/components/ToastProvider"

const UpdatePrompt = () => {
    const [submitting, setSubmitting] = useState(false);
    const [post, setPost] = useState({ prompt: "", tag: "", visibility: "public" });
    const [error, setError] = useState("");

    const router = useRouter();
    const { toast } = useToast();
    const searchParams = useSearchParams();
    const promptId = searchParams.get("id");

    useEffect(() => {
        const getPromptDetails = async () => {
            const response = await fetch(`/api/prompt/${promptId}`);
            const data = await response.json();
            setPost({
                prompt: data.prompt,
                tag: data.tag,
                visibility: data.visibility ?? "public",
            });
        }
        if (promptId) getPromptDetails();
    }, [promptId])

    const editPrompt = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        try {
            const res = await fetch(`/api/prompt/${promptId}`, {
                method: "PATCH",
                body: JSON.stringify({
                    prompt: post.prompt,
                    tag: post.tag,
                    visibility: post.visibility,
                }),
            })
            if (res.ok) {
                toast({
                    title: "Changes saved",
                    description: post.visibility === "private" ? "The prompt is private." : undefined,
                    action: { label: "View profile", onClick: () => router.push("/profile") },
                });
                router.push("/");
            } else if (res.status === 401) {
                setError("Please sign in first.");
            } else if (res.status === 403) {
                setError("You can only edit your own prompts.");
            } else {
                setError("Failed to save changes.");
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
                type="Edit"
                post={post}
                setPost={setPost}
                submitting={submitting}
                error={error}
                handleSubmit={editPrompt}
            />
        </div>
    )
}

export default UpdatePrompt