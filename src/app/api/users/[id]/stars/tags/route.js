import { isValidObjectId } from "mongoose";
import Star from "@/models/star.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { listTags } from "@/utils/collections";

// GET /api/users/:id/stars/tags -> [{ tag, count }] across the prompts the user starred
export const GET = async (req, { params }) => {
    const { id } = await params;
    if (!isValidObjectId(id)) return new Response("User not found", { status: 404 });
    try {
        const session = await auth();
        await connectToDB();
        return await listTags(Star, { ownerId: id, viewerId: session?.user?.id });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch tags", { status: 500 });
    }
}
