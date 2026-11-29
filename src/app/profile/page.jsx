"use client"

import { useEffect, useState } from "react"
import Profile from "@/components/Profile"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/ToastProvider"


const ProfileDashboard = () => {

    const router = useRouter();
    const { toast } = useToast();
    const { data: session } = useSession();
    const [allPosts, setAllPosts] = useState([]);

    const userId = session?.user?.id;

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const response = await fetch(`/api/users/${userId}/posts`);
                if (!response.ok) return;
                const data = await response.json();
                setAllPosts(data);
            } catch (error) {
                console.error(error);
            }
        };
        if (userId) fetchPosts();
    }, [userId]);

    const handleEdit = (post) => {
        router.push(`/update-prompt?id=${post._id}`);

    }
    const handleDelete = async (post) => {
        const hasConfirmed = confirm("Are you sure you want to delete this prompt?")
        if(hasConfirmed) {
            try {
                const res = await fetch(`/api/prompt/${post._id.toString()}`, {method: "DELETE"})
                if (!res.ok) throw new Error(`HTTP ${res.status}`)
                setAllPosts((posts) => posts.filter((p) => p._id !== post._id))
                toast({
                    variant: "info",
                    icon: (
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
                        </svg>
                    ),
                    title: "Prompt deleted",
                })
            } catch (error) {
                console.error(error)
                toast({
                    variant: "error",
                    title: "Couldn’t delete the prompt",
                    description: "Please try again.",
                })
            }
        }
    }



    return (
        <Profile
            userId={userId}
            isOwner
            name="My"
            desc="Welcome to your profile page"
            data={allPosts}
            handleEdit={handleEdit}
            handleDelete={handleDelete}
        />
    )
}

export default ProfileDashboard
