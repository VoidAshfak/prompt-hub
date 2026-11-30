"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import MasonryGrid from "@/components/MasonryGrid"
import PromptCard from "@/components/PromptCard"
import TagFilter from "@/components/TagFilter"

const fetchJson = async (url, signal) => {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
};

const renderPrompts = (items) => (
    <MasonryGrid>
        {items.map((post, index) => (
            <PromptCard key={post._id} index={index % 24} post={post} />
        ))}
    </MasonryGrid>
);

// A paged list with a tag filter on top, e.g. Saved or a profile's Starred tab.
//   endpoint      GET ?tag=&cursor= -> { items, nextCursor }
//   tagsEndpoint  GET -> [{ tag, count }]
//   keep(item)    optional: hide items the user removed here (unsave, unstar)
//   empty(tag)    what to show when nothing matches
//   renderItems   optional: (items) => JSX; prompt cards by default
//   noun          for messages ("prompts", "collections")
const CollectedPrompts = ({ endpoint, tagsEndpoint, keep, empty, renderItems = renderPrompts, noun = "prompts" }) => {
    const [tag, setTag] = useState(null);
    const [tags, setTags] = useState([]);
    // results are tagged with the request they answer; loading = not answered yet
    const requestKey = `${endpoint}|${tag ?? ""}`;
    const [result, setResult] = useState({ key: null, items: [], nextCursor: null, error: "" });
    const [loadingMore, setLoadingMore] = useState(false);
    const sentinelRef = useRef(null);
    const loading = result.key !== requestKey;

    useEffect(() => {
        const controller = new AbortController();
        fetchJson(tagsEndpoint, controller.signal)
            .then(setTags)
            .catch((err) => err.name !== "AbortError" && console.error("Failed to load tags:", err));
        return () => controller.abort();
    }, [tagsEndpoint]);

    const pageUrl = useCallback((cursor) => {
        const params = new URLSearchParams();
        if (tag) params.set("tag", tag);
        if (cursor) params.set("cursor", cursor);
        return `${endpoint}?${params}`;
    }, [endpoint, tag]);

    useEffect(() => {
        const controller = new AbortController();
        fetchJson(pageUrl(null), controller.signal)
            .then(({ items, nextCursor }) => setResult({ key: requestKey, items, nextCursor, error: "" }))
            .catch((err) => {
                if (err.name === "AbortError") return;
                console.error("Failed to load prompts:", err);
                setResult({ key: requestKey, items: [], nextCursor: null, error: `Could not load ${noun}. Please try again.` });
            });
        return () => controller.abort();
    }, [pageUrl, requestKey, noun]);

    const loadMore = useCallback(async () => {
        if (!result.nextCursor || loadingMore || loading) return;
        setLoadingMore(true);
        try {
            const { items, nextCursor } = await fetchJson(pageUrl(result.nextCursor));
            setResult((prev) => {
                if (prev.key !== requestKey) return prev; // filter changed meanwhile
                const seen = new Set(prev.items.map((p) => p._id));
                return { ...prev, items: [...prev.items, ...items.filter((p) => !seen.has(p._id))], nextCursor };
            });
        } catch (err) {
            console.error("Failed to load more prompts:", err);
        } finally {
            setLoadingMore(false);
        }
    }, [result.nextCursor, loadingMore, loading, pageUrl, requestKey]);

    // infinite scroll: load the next page when the sentinel nears the viewport
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !result.nextCursor) return;
        const observer = new IntersectionObserver(
            (entries) => entries[0].isIntersecting && loadMore(),
            { rootMargin: "600px 0px" }
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, result.nextCursor]);

    const items = keep ? result.items.filter(keep) : result.items;

    return (
        <div className="mt-8 flex flex-col gap-6">
            <TagFilter tags={tags} value={tag} onChange={setTag} />

            {loading && result.items.length === 0 ? (
                <div className="mt-12 flex justify-center">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-r-transparent" role="status">
                        <span className="sr-only">Loading…</span>
                    </div>
                </div>
            ) : result.error ? (
                <p role="alert" className="mt-12 text-center text-sm text-gray-500">{result.error}</p>
            ) : items.length === 0 && !loading ? (
                empty(tag)
            ) : (
                <div className={`transition-opacity duration-200 ${loading ? "opacity-50" : "opacity-100"}`}>
                    {renderItems(items)}
                    <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />
                    {loadingMore && <p role="status" className="py-6 text-center text-sm text-gray-500">Loading more…</p>}
                </div>
            )}
        </div>
    );
};

export default CollectedPrompts
