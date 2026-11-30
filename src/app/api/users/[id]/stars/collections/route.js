import { isValidObjectId } from "mongoose";
import CollectionStar from "@/models/collectionStar.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, listItems } from "@/utils/collections";

// GET /api/users/:id/stars/collections?tag=&cursor= -> { items, nextCursor }
// Collections the user starred, newest first. Stars are public; private collections stay hidden.
export const GET = async (req, { params }) => {
    const { id } = await params;
    if (!isValidObjectId(id)) return new Response("User not found", { status: 404 });
    try {
        const session = await auth();
        await connectToDB();
        const { searchParams } = new URL(req.url);
        return await listItems(CollectionStar, { ownerId: id, viewerId: session?.user?.id, searchParams, target: COLLECTIONS });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch starred collections", { status: 500 });
    }
}
