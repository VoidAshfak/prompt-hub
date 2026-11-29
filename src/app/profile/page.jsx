"use client"

import { useEffect, useState } from "react"
import Profile from "@/components/Profile"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"


const ProfileDashboard = () => {

    const router = useRouter();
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
                if (!res.ok) {
                    alert("Failed to delete prompt.")
                    return
                }
                setAllPosts((posts) => posts.filter((p) => p._id !== post._id))
            } catch (error) {
                console.error(error)
            }
        }
    }



    return (
        <Profile
            name="My"
            desc="Welcome to your profile page"
            data={allPosts}
            handleEdit={handleEdit}
            handleDelete={handleDelete}
        />
    )
}

export default ProfileDashboard
