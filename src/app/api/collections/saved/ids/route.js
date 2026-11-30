import SavedCollection from "@/models/savedCollection.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, listIds } from "@/utils/collections";

// GET /api/collections/saved/ids -> ids of the collections the signed-in user saved
export const GET = async () => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        return await listIds(SavedCollection, session.user.id, COLLECTIONS);
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch saved collections", { status: 500 });
    }
}
