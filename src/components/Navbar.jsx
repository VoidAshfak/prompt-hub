"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signIn, signOut, useSession, getProviders } from "next-auth/react";
import { AnimatePresence, motion } from "motion/react";
import { BookmarkIcon } from "@/components/SaveButton";

const PLACEHOLDER_AVATAR = "/assets/images/placeholder.jpeg";

const Nav = () => {
    const { data: session, status } = useSession();
    const pathname = usePathname();

    const [providers, setProviders] = useState(null);
    // The dropdown remembers the path it was opened on, so navigating closes it
    // automatically (no effect needed).
    const [dropdownPath, setDropdownPath] = useState(null);
    const toggleDropdown = dropdownPath === pathname;
    const setToggleDropdown = (open) => setDropdownPath(open ? pathname : null);
    const dropdownRef = useRef(null);

    const avatar = session?.user?.image || PLACEHOLDER_AVATAR;
    const handleSignOut = () => signOut({ callbackUrl: "/" });

    useEffect(() => {
        (async () => {
            const res = await getProviders();
            setProviders(res);
        })();
    }, []);

    // close the mobile dropdown on outside click or Escape
    useEffect(() => {
        if (!toggleDropdown) return;

        const handlePointerDown = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownPath(null);
            }
        };
        const handleKeyDown = (e) => {
            if (e.key === "Escape") setDropdownPath(null);
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [toggleDropdown]);

    const signInButtons = (label) =>
        providers &&
        Object.values(providers).map((provider) => (
            <button
                type='button'
                key={provider.name}
                onClick={() => signIn(provider.id)}
                className='black_btn cursor-pointer'
            >
                {label(provider)}
            </button>
        ));

    // avoid flashing the sign-in button while the session is still loading
    const avatarSkeleton = <div className='h-[37px] w-[37px] rounded-full bg-gray-200 animate-pulse' />;

    return (
        <nav className='flex-between w-full mb-16 pt-6 sm:pt-8'>
            <Link href='/' className='flex gap-2 flex-center'>
                <Image
                    src='/assets/images/logo.png'
                    alt='Prompt Hub logo'
                    width={120}
                    height={28}
                    className='object-contain'
                    priority
                />
            </Link>

            {/* Desktop Navigation */}
            <div className='sm:flex hidden'>
                {status === "loading" ? (
                    avatarSkeleton
                ) : session?.user ? (
                    <div className='flex items-center gap-3 md:gap-5'>
                        <Link href='/create-prompt' className='black_btn'>
                            Create Prompt
                        </Link>

                        <Link
                            href='/saved'
                            aria-label='Saved prompts'
                            title='Saved prompts'
                            className={`flex h-[34px] w-[34px] items-center justify-center rounded-full border transition-colors ${pathname === "/saved" ? "border-orange-300 bg-orange-50 text-orange-500" : "border-gray-300 text-gray-600 hover:border-orange-300 hover:text-orange-500"}`}
                        >
                            <BookmarkIcon filled={pathname === "/saved"} className='h-4 w-4' />
                        </Link>

                        <button type='button' onClick={handleSignOut} className='outline_btn cursor-pointer'>
                            Sign Out
                        </button>

                        <Link href='/profile' aria-label='My profile'>
                            <Image
                                src={avatar}
                                width={37}
                                height={37}
                                className='rounded-full'
                                alt='profile'
                            />
                        </Link>
                    </div>
                ) : (
                    signInButtons((provider) => `Sign In with ${provider.name}`)
                )}
            </div>

            {/* Mobile Navigation */}
            <div className='sm:hidden flex relative' ref={dropdownRef}>
                {status === "loading" ? (
                    avatarSkeleton
                ) : session?.user ? (
                    <div className='flex'>
                        <button
                            type='button'
                            onClick={() => setToggleDropdown(!toggleDropdown)}
                            aria-label='Open menu'
                            aria-expanded={toggleDropdown}
                            aria-haspopup='menu'
                            className='rounded-full cursor-pointer'
                        >
                            <Image
                                src={avatar}
                                width={37}
                                height={37}
                                className='rounded-full'
                                alt='profile'
                            />
                        </button>

                        <AnimatePresence>
                        {toggleDropdown && (
                            <motion.div
                                role='menu'
                                className='dropdown z-50 origin-top-right shadow-lg border border-gray-100'
                                initial={{ opacity: 0, scale: 0.95, y: -8 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: -8 }}
                                transition={{ duration: 0.15, ease: "easeOut" }}
                            >
                                <Link
                                    href='/profile'
                                    role='menuitem'
                                    className='dropdown_link'
                                    onClick={() => setToggleDropdown(false)}
                                >
                                    My Profile
                                </Link>
                                <Link
                                    href='/create-prompt'
                                    role='menuitem'
                                    className='dropdown_link'
                                    onClick={() => setToggleDropdown(false)}
                                >
                                    Create Prompt
                                </Link>
                                <Link
                                    href='/saved'
                                    role='menuitem'
                                    className='dropdown_link'
                                    onClick={() => setToggleDropdown(false)}
                                >
                                    Saved
                                </Link>
                                <button
                                    type='button'
                                    role='menuitem'
                                    onClick={() => {
                                        setToggleDropdown(false);
                                        handleSignOut();
                                    }}
                                    className='mt-5 w-full black_btn cursor-pointer'
                                >
                                    Sign Out
                                </button>
                            </motion.div>
                        )}
                        </AnimatePresence>
                    </div>
                ) : (
                    signInButtons(() => "Sign In")
                )}
            </div>
        </nav>
    );
};

export default Nav;
