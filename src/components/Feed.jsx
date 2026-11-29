"use client"

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatePresence, motion } from 'motion/react';
import PromptCardList from '@/components/PromptCardList';

const PAGE_SIZE = 24;
const DEBOUNCE_MS = 250;

const fetchPage = async ({ query, cursor, signal }) => {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (query) params.set("q", query);
    if (cursor) params.set("cursor", cursor);
    const response = await fetch(`/api/prompt?${params}`, { signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json(); // { items, nextCursor }
};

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
                setResult({ query, posts: [], nextCursor: null, error: 'Could not load prompts. Please try again.' });
            });

        return () => controller.abort();
    }, [query]);

    const loadMore = useCallback(async () => {
        if (!nextCursor || loadingMore || loading) return;
        const controller = new AbortController();
        loadMoreController.current = controller;
        setLoadingMore(true);
        try {
            const { items, nextCursor: cursor } = await fetchPage({ query, cursor: nextCursor, signal: controller.signal });
            // ignore the page if the query changed while it was loading
            setResult((prev) => prev.query === query
                ? { ...prev, posts: [...prev.posts, ...items], nextCursor: cursor }
                : prev);
        } catch (err) {
            if (err.name !== 'AbortError') console.error("Failed to load more posts:", err);
        } finally {
            if (loadMoreController.current === controller) setLoadingMore(false);
        }
    }, [nextCursor, loadingMore, loading, query]);

    // infinite scroll: load the next page when the sentinel nears the viewport
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !nextCursor) return;
        const observer = new IntersectionObserver(
            (entries) => entries[0].isIntersecting && loadMore(),
            { rootMargin: '600px 0px' }
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore, nextCursor]);

    const handleTagClick = (tag) => {
        setSearchText(tag);
        setQuery(tag.trim());
    }

    const clearSearch = () => {
        setSearchText('');
        setQuery('');
    }

    return (
        <section className='feed'>
            <motion.form
                role='search'
                className='relative w-full max-w-xl flex-center'
                onSubmit={(e) => e.preventDefault()}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25, ease: "easeOut" }}
            >
                <input
                    className='search_input peer'
                    type='text'
                    enterKeyHint='search'
                    aria-label='Search prompts by tag, username or text'
                    placeholder='Search for a tag or a username'
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && clearSearch()}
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
                                {error || <>No prompts match &ldquo;{query}&rdquo;.</>}{' '}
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
                        />
                    </div>

                    <div ref={sentinelRef} aria-hidden='true' className='h-px w-full' />
                    {loadingMore && (
                        <p role='status' className='pb-10 text-sm text-gray-500'>Loading more…</p>
                    )}
                </>
            )}
        </section>
    )
}

export default Feed
