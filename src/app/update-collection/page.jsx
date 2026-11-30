"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import CollectionForm, { toDraft } from "@/components/CollectionForm"
import { useToast } from "@/components/ToastProvider"

const EditCollection = () => {
    const id = useSearchParams().get("id");
    const router = useRouter();
    const { toast } = useToast();
    // tagged with the id it was loaded for, so a new id shows the loader again
    const [loaded, setLoaded] = useState({ id: null, draft: null, error: "" });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!id) return;
        const controller = new AbortController();
        fetch(`/api/collections/${id}`, { signal: controller.signal })
            .then(async (res) => {
                if (!res.ok) throw new Error(res.status === 404 ? "This collection doesn’t exist." : `HTTP ${res.status}`);
                setLoaded({ id, draft: toDraft(await res.json()), error: "" });
            })
            .catch((err) => {
                if (err.name !== "AbortError") setLoaded({ id, draft: null, error: err.message || "Could not load the collection." });
            });
        return () => controller.abort();
    }, [id]);

    const ready = loaded.id === id;
    const setDraft = (update) =>
        setLoaded((prev) => ({ ...prev, draft: typeof update === "function" ? update(prev.draft) : update }));

    const saveCollection = async (payload) => {
        setSubmitting(true);
        setError("");
        try {
            const res = await fetch(`/api/collections/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
            if (res.ok) {
                toast({ title: "Collection saved", description: `${payload.cards.length} cards.` });
                router.push("/profile");
            } else if (res.status === 400) {
                setError(await res.text());
            } else if (res.status === 401 || res.status === 403) {
                setError("You can only edit your own collections.");
            } else {
                setError("Failed to save the collection.");
            }
        } catch (err) {
            console.error(err);
            setError("Network error. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    if (!id) return <p className="mt-16 text-center text-sm text-gray-500">No collection selected.</p>;
    if (!ready) return <p className="mt-16 text-center text-sm text-gray-500">Loading&hellip;</p>;
    if (!loaded.draft) return <p className="mt-16 text-center text-sm text-gray-500">{loaded.error}</p>;

    return (
        <CollectionForm
            type="Edit"
            draft={loaded.draft}
            setDraft={setDraft}
            submitting={submitting}
            error={error}
            handleSubmit={saveCollection}
        />
    );
};

const UpdateCollection = () => (
    <Suspense>
        <EditCollection />
    </Suspense>
);

export default UpdateCollection
