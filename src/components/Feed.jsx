"use client"

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatePresence, motion, useScroll, useMotionValueEvent } from 'motion/react';
import PromptCardList from '@/components/PromptCardList';
import { useToast } from '@/components/ToastProvider';

const PAGE_SIZE = 12;
const DEBOUNCE_MS = 250;
const DOCK_TOP = 16;          // px from the viewport top when docked (matches top-4)
const SCROLL_THRESHOLD = 6;   // ignore tiny scroll jitter when detecting direction

// Sticky search bar: docks at the top once scrolled past, hides while scrolling
// down, slides back in as soon as the user scrolls up. Stays visible while focused.
const useDockedSearch = (anchorRef, focused) => {
    const { scrollY } = useScroll();
    const [docked, setDocked] = useState(false);
    const [scrollingDown, setScrollingDown] = useState(false);
    const lastY = useRef(0);

    useMotionValueEvent(scrollY, "change", (y) => {
        const anchor = anchorRef.current;
        if (anchor) setDocked(anchor.getBoundingClientRect().top < DOCK_TOP);

        const delta = y - lastY.current;
        if (Math.abs(delta) < SCROLL_THRESHOLD) return;
        setScrollingDown(delta > 0);
        lastY.current = y;
    });

    return { docked, hidden: docked && scrollingDown && !focused };
};

// Star counts can change between pages, so a prompt may move across a page boundary.
// Skip any already shown (React keys must stay unique).
const appendNew = (posts, items) => {
    const seen = new Set(posts.map((p) => p._id));
    return [...posts, ...items.filter((p) => !seen.has(p._id))];
};

const fetchPage = async ({ query, cursor, signal }) => {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (query) params.set("q", query);
    if (cursor) params.set("cursor", cursor);
    // prompts and collections, mixed (item.type)
    const response = await fetch(`/api/feed?${params}`, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json(); // { items, nextCursor }
};

// "Load more" over the blurred peek of the next page. It overlaps the peek, so the
// upcoming cards fade out behind it.
const LoadMoreButton = ({ count, loading, onClick }) => (
    <motion.div
        className='relative z-10 -mt-32 flex w-full justify-center bg-gradient-to-b from-transparent via-[#fafafa]/70 to-[#fafafa] pb-16 pt-20'
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
    >
        <motion.button
            type='button'
            onClick={onClick}
            disabled={loading}
            aria-busy={loading}
            className='group flex cursor-pointer items-center gap-2 rounded-full border border-gray-900 bg-gray-900 py-2.5 pl-5 pr-2.5 text-sm font-medium text-white shadow-lg shadow-black/10 transition-colors hover:bg-white hover:text-gray-900 disabled:cursor-wait'
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
        >
            {loading ? 'Loading\u2026' : 'Load more'}
            <span className='flex h-6 min-w-6 items-center justify-center rounded-full bg-white/15 px-1.5 text-xs tabular-nums transition-colors group-hover:bg-gray-900/10'>
                {loading ? (
                    <span className='h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent' />
                ) : count ? (
                    `+${count}`
                ) : (
                    <svg
                        aria-hidden='true'
                        viewBox='0 0 24 24'
                        fill='none'
                        stroke='currentColor'
                        strokeWidth='2.4'
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        className='nudge_down h-3.5 w-3.5 motion-reduce:animate-none'
                    >
                        <path d='M12 5v14M6 13l6 6 6-6' />
                    </svg>
                )}
            </span>
        </motion.button>
    </motion.div>
);

const Feed = () => {
    const [searchText, setSearchText] = useState('');
    const [query, setQuery] = useState('');
    // results are tagged with the query they belong to; loading = they don't match the current query yet
    const [result, setResult] = useState({ query: null, posts: [], nextCursor: null, error: '' });
    const [loadingMore, setLoadingMore] = useState(false);

    const { posts, nextCursor, error } = result;
    const loading = result.query !== query;

    const sentinelRef = useRef(null);
    const loadMoreController = useRef(null);
    const { toast } = useToast();

    const searchAnchorRef = useRef(null);
    const [searchFocused, setSearchFocused] = useState(false);
    const { docked, hidden } = useDockedSearch(searchAnchorRef, searchFocused);

    // debounce typing before hitting the server
    useEffect(() => {
        const timeout = setTimeout(() => setQuery(searchText.trim()), DEBOUNCE_MS);
        return () => clearTimeout(timeout);
    }, [searchText]);

    // first page for the current query; aborting drops responses for stale queries
    useEffect(() => {
        const controller = new AbortController();
        loadMoreController.current?.abort();

        fetchPage({ query, signal: controller.signal })
            .then(({ items, nextCursor }) => {
                setResult({ query, posts: items, nextCursor, error: '' });
            })
            .catch((err) => {
                if (err.name === 'AbortError') return;
                console.error("Failed to fetch posts:", err);
                setResult({ query, posts: [], nextCursor: null, error: 'Could not load the feed. Please try again.' });
            });

        return () => controller.abort();
    }, [query]);

    // The next page is fetched ahead of time, when the reader nears the end of the list.
    // Its first cards peek out below the grid (blurred) until "Load more" reveals them.
    const pageKey = `${query}|${nextCursor}`;
    const [ahead, setAhead] = useState(null); // { key, items, nextCursor } for pageKey
    const prefetchRef = useRef(null); // { key, promise } of the request in flight
    const upcoming = !loading && ahead?.key === pageKey ? ahead : null;

    const prefetch = useCallback(() => {
        if (!nextCursor || loading) return null;
        if (prefetchRef.current?.key === pageKey) return prefetchRef.current.promise;

        loadMoreController.current?.abort();
        const controller = new AbortController();
        loadMoreController.current = controller;
        const key = pageKey;
        const promise = fetchPage({ query, cursor: nextCursor, signal: controller.signal })
            .then((page) => {
                const next = { key, items: page.items, nextCursor: page.nextCursor };
                setAhead(next);
                return next;
            })
            .catch((err) => {
                if (prefetchRef.current?.key === key) prefetchRef.current = null; // allow a retry
                if (err.name !== 'AbortError') throw err;
                return null;
            });
        prefetchRef.current = { key, promise };
        return promise;
    }, [nextCursor, loading, pageKey, query]);

    const loadMoreRef = useRef(null);

    const loadMore = useCallback(async () => {
        if (!nextCursor || loadingMore || loading) return;
        setLoadingMore(true);
        try {
            const page = upcoming ?? (await prefetch());
            if (!page) return;
            // ignore the page if the query changed while it was loading
            setResult((prev) => prev.query === query
                ? { ...prev, posts: appendNew(prev.posts, page.items), nextCursor: page.nextCursor }
                : prev);
        } catch (err) {
            console.error("Failed to load more posts:", err);
            toast({
                id: 'load-more',
                variant: 'error',
                title: 'Couldn\u2019t load more',
                description: 'Check your connection and try again.',
                action: { label: 'Retry', onClick: () => loadMoreRef.current?.() },
            });
        } finally {
            setLoadingMore(false);
        }
    }, [nextCursor, loadingMore, loading, upcoming, prefetch, query, toast]);

    useEffect(() => {
        loadMoreRef.current = loadMore;
    });

    // fetch the next page once the end of the list comes near
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !nextCursor || upcoming) return;
        const observer = new IntersectionObserver(
            (entries) => entries[0].isIntersecting && prefetch()?.catch((err) => console.error("Prefetch failed:", err)),
            { rootMargin: '800px 0px' }
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [prefetch, nextCursor, upcoming]);

    // stable: collection stacks are memoized on it
    const handleTagClick = useCallback((tag) => {
        setSearchText(tag);
        setQuery(tag.trim());
    }, []);

    const removeItem = useCallback((id) => {
        setResult((prev) => ({ ...prev, posts: prev.posts.filter((item) => item._id !== id) }));
    }, []);

    const clearSearch = () => {
        setSearchText('');
        setQuery('');
    }

    return (
        <section className='feed'>
            {/* marks where the search bar sits in the page, to know when it is docked */}
            <div ref={searchAnchorRef} aria-hidden='true' className='h-0 w-full' />

            <motion.div
                className='sticky top-4 z-40 w-full max-w-xl'
                animate={{ y: hidden ? "-160%" : "0%" }}
                transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.8 }}
            >
            <motion.form
                role='search'
                data-tour='search'
                className='relative w-full flex-center'
                onSubmit={(e) => e.preventDefault()}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0, scale: docked ? 0.97 : 1 }}
                transition={{
                    default: { duration: 0.5, delay: 0.25, ease: "easeOut" },
                    scale: { type: "spring", stiffness: 300, damping: 24 },
                }}
            >
                <input
                    className={`search_input peer ${docked ? 'bg-white shadow-2xl ring-1 ring-black/5' : ''}`}
                    type='text'
                    enterKeyHint='search'
                    aria-label='Search prompts and collections by tag, username or text'
                    placeholder='Search prompts and collections'
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && clearSearch()}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                />

                <svg
                    aria-hidden='true'
                    viewBox='0 0 24 24'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='2'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    className='pointer-events-none absolute left-5 h-4 w-4 text-gray-400 transition-colors duration-200 peer-focus:text-orange-500'
                >
                    <circle cx='11' cy='11' r='7' />
                    <path d='m20 20-3.5-3.5' />
                </svg>

                <AnimatePresence>
                    {searchText && (
                        <motion.button
                            type='button'
                            aria-label='Clear search'
                            onClick={clearSearch}
                            className='absolute right-4 flex h-6 w-6 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer'
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.6 }}
                            whileTap={{ scale: 0.85 }}
                            transition={{ duration: 0.15 }}
                        >
                            <svg aria-hidden='true' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' className='h-3.5 w-3.5'>
                                <path d='M18 6 6 18M6 6l12 12' />
                            </svg>
                        </motion.button>
                    )}
                </AnimatePresence>
            </motion.form>
            </motion.div>

            {loading && posts.length === 0 ? (
                <div
                    className="mt-20 inline-block h-16 w-16 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"
                    role="status">
                    <span
                        className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]"
                    >Loading...</span>
                </div>
            ) : (
                <>
                    <AnimatePresence>
                        {!loading && (error || (query && posts.length === 0)) && (
                            <motion.p
                                key='feed-message'
                                className='mt-16 text-center text-sm text-gray-500'
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                role='status'
                            >
                                {error || <>Nothing matches &ldquo;{query}&rdquo;.</>}{' '}
                                {query && (
                                    <button type='button' onClick={clearSearch} className='font-medium text-orange-600 hover:underline cursor-pointer'>
                                        Clear search
                                    </button>
                                )}
                            </motion.p>
                        )}
                    </AnimatePresence>

                    {/* keep old results visible (dimmed) while a new search loads */}
                    <div className={`w-full transition-opacity duration-200 ${loading ? 'opacity-50' : 'opacity-100'}`}>
                        <PromptCardList
                            data={posts}
                            handleTagClick={handleTagClick}
                            onCollectionDeleted={removeItem}
                            // next page's first cards, blurred under each column
                            peek={!loading && nextCursor ? upcoming?.items ?? [] : null}
                        />
                    </div>

                    <div ref={sentinelRef} aria-hidden='true' className='h-px w-full' />

                    <AnimatePresence mode='wait'>
                        {!loading && nextCursor ? (
                            <LoadMoreButton
                                key='load-more'
                                count={upcoming?.items.length}
                                loading={loadingMore}
                                onClick={loadMore}
                            />
                        ) : !loading && posts.length > 0 ? (
                            <motion.p
                                key='feed-end'
                                className='flex items-center gap-2 pb-16 pt-4 text-sm text-gray-400'
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                            >
                                <span className='h-px w-10 bg-gray-300' />
                                You&rsquo;re all caught up
                                <span className='h-px w-10 bg-gray-300' />
                            </motion.p>
                        ) : null}
                    </AnimatePresence>
                </>
            )}
        </section>
    )
}

export default Feed
