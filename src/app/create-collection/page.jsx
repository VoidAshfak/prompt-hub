"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import CollectionForm, { emptyDraft } from "@/components/CollectionForm"
import { useToast } from "@/components/ToastProvider"

const CreateCollection = () => {
    const [draft, setDraft] = useState(emptyDraft);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();
    const { toast } = useToast();

    const createCollection = async (payload) => {
        setSubmitting(true);
        setError("");
        try {
            const res = await fetch("/api/collections", { method: "POST", body: JSON.stringify(payload) });
            if (res.ok) {
                const isPrivate = payload.visibility === "private";
                toast({
                    title: isPrivate ? "Private collection created" : "Collection published",
                    description: isPrivate
                        ? "Only you can see it, on your profile."
                        : `${payload.cards.length} cards, live on the home page.`,
                    action: { label: "View profile", onClick: () => router.push("/profile") },
                });
                router.push(isPrivate ? "/profile" : "/");
            } else if (res.status === 401) {
                setError("Please sign in first.");
            } else if (res.status === 400) {
                setError(await res.text());
            } else {
                setError("Failed to create the collection.");
            }
        } catch (err) {
            console.error(err);
            setError("Network error. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <CollectionForm
            type="Create"
            draft={draft}
            setDraft={setDraft}
            submitting={submitting}
            error={error}
            handleSubmit={createCollection}
        />
    );
};

export default CreateCollection
