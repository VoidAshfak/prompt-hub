"use client";

import { useSession } from "next-auth/react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";



const PromptCard = ({ post, index = 0, handleTagClick, handleEdit, handleDelete }) => {

    const { data: session } = useSession();
    const pathName = usePathname();
    const router = useRouter();
    const [copied, setCopied] = useState("");


    const handleCopy = () => {
        setCopied(post.prompt)
        navigator.clipboard.writeText(post.prompt);
        setTimeout(() => setCopied(""), 5000);
    }

    const handleRedirect = () => {
        if (session?.user.id === post.creator._id) {
            router.push("/profile");
        } else {
            router.push(`/profile/${post.creator._id}`);
        }
    }

    return (
        <motion.div
            className="prompt_card"
            initial={{ opacity: 0, y: 24 }}
            animate={{
                opacity: 1,
                y: 0,
                // stagger the first cards, cap the delay so long lists don't lag
                transition: { duration: 0.4, ease: "easeOut", delay: Math.min(index, 8) * 0.06 },
            }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            whileHover={{ y: -4, transition: { type: "spring", stiffness: 300, damping: 20 } }}
        >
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

                <motion.div
                    className="copy_btn"
                    onClick={handleCopy}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.85 }}
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                            key={copied === post.prompt ? "tick" : "copy"}
                            className="flex"
                            initial={{ opacity: 0, scale: 0.5, rotate: -45 }}
                            animate={{ opacity: 1, scale: 1, rotate: 0 }}
                            exit={{ opacity: 0, scale: 0.5, rotate: 45 }}
                            transition={{ duration: 0.15 }}
                        >
                            <Image
                                src={
                                    copied === post.prompt
                                        ? "/assets/icons/tick.svg"
                                        : "/assets/icons/copy.svg"
                                }
                                alt="copy"
                                width={12}
                                height={12}
                            />
                        </motion.span>
                    </AnimatePresence>
                </motion.div>
            </div>

            <p className="my-4 text-sm text-gray-700">{post.prompt}</p>
            <p
                className="text-sm blue_gradient cursor-pointer"
                onClick={() => handleTagClick?.(post.tag)}
            >
                {post.tag}
            </p>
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
        </motion.div>
    )
}

export default PromptCard