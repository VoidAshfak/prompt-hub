import { isValidObjectId } from "mongoose";
import CollectionStar from "@/models/collectionStar.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, listTags } from "@/utils/collections";

// GET /api/users/:id/stars/collections/tags -> [{ tag, count }] across the collections the user starred
export const GET = async (req, { params }) => {
    const { id } = await params;
    if (!isValidObjectId(id)) return new Response("User not found", { status: 404 });
    try {
        const session = await auth();
        await connectToDB();
        return await listTags(CollectionStar, { ownerId: id, viewerId: session?.user?.id, target: COLLECTIONS });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch tags", { status: 500 });
    }
}
