"use client";

import { useSession } from "next-auth/react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import SaveButton from "@/components/SaveButton";
import StarButton from "@/components/StarButton";
import PrivateBadge from "@/components/PrivateBadge";
import { useToast } from "@/components/ToastProvider";

const COPY_FEEDBACK_MS = 2000;

// `peek`: shown as a blurred, cut-off preview of the next page (not interactive).
const PromptCard = ({ post, index = 0, peek = false, handleTagClick, handleEdit, handleDelete }) => {

    const { data: session } = useSession();
    const pathName = usePathname();
    const router = useRouter();
    const { toast } = useToast();
    const [copyStatus, setCopyStatus] = useState("idle"); // "idle" | "copied" | "failed"
    const [burst, setBurst] = useState(0); // bumps on every click to replay the ripple
    const resetTimer = useRef(null);
    const copied = copyStatus === "copied";

    useEffect(() => () => clearTimeout(resetTimer.current), []);

    const handleCopy = async () => {
        let status = "copied";
        try {
            await navigator.clipboard.writeText(post.prompt);
        } catch {
            status = "failed"; // e.g. clipboard blocked or non-secure context
        }
        setCopyStatus(status);
        setBurst((n) => n + 1);
        toast(status === "copied"
            ? {
                id: "copy", // one copy toast at a time
                title: "Prompt copied",
                description: "Paste it into your favourite AI tool.",
            }
            : {
                id: "copy",
                variant: "error",
                title: "Couldn’t copy the prompt",
                description: "Your browser blocked clipboard access. Select the text and copy it instead.",
            });
        // restart the timer so rapid clicks don't get cut short by an older one
        clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() => setCopyStatus("idle"), COPY_FEEDBACK_MS);
    }

    const handleRedirect = () => {
        if (session?.user.id === post.creator._id) {
            router.push("/profile");
        } else {
            router.push(`/profile/${post.creator._id}`);
        }
    }

    return (
        // Outer: Motion enter/exit only. It never moves on hover, so it is a stable hover target.
        // Inner: the hover lift is pure CSS (`group-hover:` in .prompt_card), separate from
        // Motion's transform, so it can't inherit the entrance delay or jitter at the edge.
        <motion.div
            className={`group w-full ${peek ? "peek_card" : "peek_reveal"}`}
            data-tour={peek ? undefined : "prompt-card"}
            inert={peek || undefined}
            aria-hidden={peek || undefined}
            initial={{ opacity: 0, y: 24 }}
            animate={{
                opacity: 1,
                y: 0,
                // stagger the first cards, cap the delay so long lists don't lag
                transition: { duration: 0.4, ease: "easeOut", delay: Math.min(index, 8) * 0.06 },
            }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
        >
        <div className="prompt_card">
            <div className="flex justify-between items-start gap-5">
                    <div 
                    onClick={handleRedirect}
                    className="flex-1 flex justify-start items-center gap-3 cursor-pointer"
                    >
                        <Image
                            src={post.creator?.image || '/assets/images/placeholder.jpeg'}
                            alt="user_image"
                            width={40}
                            height={40}
                            className="rounded-full object-contain"
                        />

                        <div className="flex flex-col">
                            <h3 className="font-semibold text-gray-900">{post.creator.username}</h3>
                            <p className="text-sm text-gray-500">{post.creator.email}</p>
                        </div>
                    </div>

                <div className="flex shrink-0 items-center gap-2">
                    <SaveButton promptId={post._id} />
                    <div className="relative shrink-0">
                        <motion.button
                            type="button"
                            className="copy_btn relative"
                            onClick={handleCopy}
                            aria-label={copied ? "Prompt copied" : "Copy prompt"}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.85 }}
                            animate={{
                                backgroundColor:
                                    copyStatus === "copied" ? "rgba(220, 252, 231, 1)"   // green-100
                                    : copyStatus === "failed" ? "rgba(254, 226, 226, 1)" // red-100
                                    : "rgba(255, 255, 255, 0.1)",
                            }}
                            transition={{ backgroundColor: { duration: 0.25 } }}
                        >
                            {/* ripple: a new key on every click replays it */}
                            {burst > 0 && (
                                <motion.span
                                    key={burst}
                                    aria-hidden="true"
                                    className={`pointer-events-none absolute inset-0 rounded-full border-2 ${copyStatus === "failed" ? "border-red-400" : "border-green-400"}`}
                                    initial={{ scale: 1, opacity: 0.7 }}
                                    animate={{ scale: 2.4, opacity: 0 }}
                                    transition={{ duration: 0.55, ease: "easeOut" }}
                                />
                            )}

                            <AnimatePresence mode="wait" initial={false}>
                                <motion.span
                                    key={copied ? "tick" : "copy"}
                                    className="flex"
                                    initial={{ opacity: 0, scale: 0.3, rotate: -90 }}
                                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                                    exit={{ opacity: 0, scale: 0.3, rotate: 90 }}
                                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                                >
                                    <Image
                                        src={copied ? "/assets/icons/tick.svg" : "/assets/icons/copy.svg"}
                                        alt=""
                                        width={12}
                                        height={12}
                                    />
                                </motion.span>
                            </AnimatePresence>
                        </motion.button>

                    </div>
                </div>
            </div>

            <p className="my-4 whitespace-pre-line break-words text-sm text-gray-700">{post.prompt}</p>
            <div className="flex items-center justify-between gap-3">
                <p
                    className="text-sm blue_gradient cursor-pointer"
                    onClick={() => handleTagClick?.(post.tag)}
                >
                    {post.tag}
                </p>
                <div className="flex shrink-0 items-center gap-2">
                    {post.visibility === "private" && <PrivateBadge />}
                    <StarButton promptId={post._id} starCount={post.starCount ?? 0} />
                </div>
            </div>
            {session?.user.id === post.creator._id && pathName === "/profile" && (
                <div className='mt-5 flex-center gap-4 border-t border-gray-100 pt-3'>
                    <p
                        className='text-sm green_gradient cursor-pointer'
                        onClick={handleEdit}
                    >
                        Edit
                    </p>
                    <p
                        className='text-sm orange_gradient cursor-pointer'
                        onClick={handleDelete}
                    >
                        Delete
                    </p>
                </div>
            )}
        </div>
        </motion.div>
    )
}

export default PromptCard