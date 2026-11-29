import { isValidObjectId } from "mongoose";
import Prompt from "@/models/prompt.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { PUBLIC_FILTER } from "@/utils/visibility";

// GET /api/users/:id/posts -> the user's prompts, newest first.
// Their own private prompts are included only when they ask for their own profile.
export const GET = async (req, { params }) => {
    const { id } = await params
    if (!isValidObjectId(id)) return new Response("User not found", { status: 404 })

    try {
        const session = await auth();
        const isOwner = session?.user?.id === id;

        await connectToDB();

        const prompts = await Prompt.find({
            creator: id,
            ...(isOwner ? {} : PUBLIC_FILTER),
        })
            .sort({ _id: -1 })
            .populate("creator", "username email image");

        return new Response(JSON.stringify(prompts), {
            status: 200
        })
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch prompts", {status: 500})
    }
}
