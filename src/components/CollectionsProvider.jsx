"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useSession } from "next-auth/react"

// Which prompts and collections the signed-in user has starred and saved, shared by
// every card.
// Each list is loaded once per sign-in. Toggles update the UI at once and roll back
// on failure. Star counts returned by the server are kept per prompt, so a card shows
// the latest count even if its own data is older.

const EMPTY_IDS = new Set();
const EMPTY_COUNTS = {};

const useIdCollection = (userId, kind) => {
    // tagged with the user it belongs to, so signing out/in never shows stale state
    const [state, setState] = useState({ userId: null, ids: EMPTY_IDS, counts: EMPTY_COUNTS });
    const loaded = !!userId && state.userId === userId;
    const ids = loaded ? state.ids : EMPTY_IDS;
    const counts = loaded ? state.counts : EMPTY_COUNTS;
    const pending = useRef(new Set()); // prompt ids with a request in flight

    useEffect(() => {
        if (!userId) return;
        const controller = new AbortController();
        // kind is the API path: "stars", "saved", "collections/stars", "collections/saved"
        fetch(`/api/${kind}/ids`, { signal: controller.signal })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
            .then((list) => setState({ userId, ids: new Set(list), counts: {} }))
            .catch((err) => {
                if (err.name !== "AbortError") console.error(`Failed to load ${kind}:`, err);
            });
        return () => controller.abort();
    }, [userId, kind]);

    const apply = useCallback((promptId, on, count) => {
        setState((prev) => {
            const ids = new Set(prev.ids);
            if (on) ids.add(promptId);
            else ids.delete(promptId);
            const counts = count === undefined ? prev.counts : { ...prev.counts, [promptId]: count };
            return { ...prev, ids, counts };
        });
    }, []);

    // Latest state for async callers (e.g. an Undo button in a toast created earlier),
    // so they never act on a stale snapshot.
    const latest = useRef({ loaded, ids, counts });
    useEffect(() => {
        latest.current = { loaded, ids, counts };
    });

    // Puts the prompt in (on = true) or out of the collection.
    // `count`: the count the card shows now, for an optimistic +1/-1 (stars only).
    // Returns { on } when done, { error } when the request failed (state rolled back),
    // or null when skipped (not loaded, already in that state, or a request in flight).
    const setTo = useCallback(async (promptId, on, count) => {
        const { loaded, ids, counts } = latest.current;
        if (!loaded || pending.current.has(promptId) || ids.has(promptId) === on) return null;
        const before = counts[promptId];
        const optimistic = count === undefined ? undefined : Math.max(0, count + (on ? 1 : -1));
        pending.current.add(promptId);
        apply(promptId, on, optimistic);
        try {
            const res = await fetch(`/api/${kind}/${promptId}`, { method: on ? "PUT" : "DELETE" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (typeof data.starCount === "number") apply(promptId, on, data.starCount);
            return { on };
        } catch (error) {
            console.error(`Failed to update ${kind}:`, error);
            apply(promptId, !on, count === undefined ? undefined : before ?? count);
            return { error };
        } finally {
            pending.current.delete(promptId);
        }
    }, [apply, kind]);

    return useMemo(() => ({
        signedIn: !!userId,
        loaded,
        has: (promptId) => ids.has(String(promptId)),
        count: (promptId, fallback = 0) => counts[String(promptId)] ?? fallback,
        set: (promptId, on, count) => setTo(String(promptId), on, count),
        toggle: (promptId, count) => setTo(String(promptId), !ids.has(String(promptId)), count),
    }), [userId, loaded, ids, counts, setTo]);
};

const StarsContext = createContext(null);
const SavedContext = createContext(null);
const CollectionStarsContext = createContext(null);
const SavedCollectionsContext = createContext(null);

export const CollectionsProvider = ({ children }) => {
    const { data: session, status } = useSession();
    const userId = status === "authenticated" ? session?.user?.id : null;

    const stars = useIdCollection(userId, "stars");
    const saved = useIdCollection(userId, "saved");
    const collectionStars = useIdCollection(userId, "collections/stars");
    const savedCollections = useIdCollection(userId, "collections/saved");

    return (
        <StarsContext.Provider value={stars}>
            <SavedContext.Provider value={saved}>
                <CollectionStarsContext.Provider value={collectionStars}>
                    <SavedCollectionsContext.Provider value={savedCollections}>{children}</SavedCollectionsContext.Provider>
                </CollectionStarsContext.Provider>
            </SavedContext.Provider>
        </StarsContext.Provider>
    );
};

const useRequired = (context, name) => {
    const value = useContext(context);
    if (!value) throw new Error(`${name} must be used inside <CollectionsProvider>`);
    return value;
};

export const useStars = () => useRequired(StarsContext, "useStars");
export const useSaved = () => useRequired(SavedContext, "useSaved");
export const useCollectionStars = () => useRequired(CollectionStarsContext, "useCollectionStars");
export const useSavedCollections = () => useRequired(SavedCollectionsContext, "useSavedCollections");
