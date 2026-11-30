import SavedCollection from "@/models/savedCollection.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, listTags } from "@/utils/collections";

// GET /api/collections/saved/tags -> [{ tag, count }] across the signed-in user's saved collections
export const GET = async () => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        return await listTags(SavedCollection, { ownerId: session.user.id, viewerId: session.user.id, target: COLLECTIONS });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch tags", { status: 500 });
    }
}
