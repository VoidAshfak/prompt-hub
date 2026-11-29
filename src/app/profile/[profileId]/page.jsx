"use client"

import React, { useEffect, useState } from "react"
import Profile from "@/components/Profile"



const ProfileDashboard =  ({params}) => {
    const { profileId } = React.use(params);
    const [allPosts, setAllPosts] = useState([]);

    useEffect(() => {
        const fetchPosts = async () => {
            try {
                const response = await fetch(`/api/users/${profileId}/posts`);
                if (!response.ok) return;
                const data = await response.json();
                setAllPosts(data);
            } catch (error) {
                console.error(error);
            }
        };
        fetchPosts();
    }, [profileId]);

    const username = allPosts[0]?.creator?.username;

    return (
        <Profile
            userId={profileId}
            name={username ? `${username}'s` : "User's"}
            desc={username ? `Welcome to ${username}'s profile page` : "Welcome to this profile page"}
            data={allPosts}
        />
    )
}

export default ProfileDashboard
