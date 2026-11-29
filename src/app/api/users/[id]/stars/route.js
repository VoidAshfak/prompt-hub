import { isValidObjectId } from "mongoose";
import Star from "@/models/star.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { listPrompts } from "@/utils/collections";

// GET /api/users/:id/stars?tag=&cursor= -> { items, nextCursor }
// Prompts the user starred, newest first. Stars are public; private prompts stay hidden.
export const GET = async (req, { params }) => {
    const { id } = await params;
    if (!isValidObjectId(id)) return new Response("User not found", { status: 404 });
    try {
        const session = await auth();
        await connectToDB();
        const { searchParams } = new URL(req.url);
        return await listPrompts(Star, { ownerId: id, viewerId: session?.user?.id, searchParams });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch starred prompts", { status: 500 });
    }
}
