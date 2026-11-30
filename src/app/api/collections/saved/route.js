import SavedCollection from "@/models/savedCollection.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, listItems } from "@/utils/collections";

// GET /api/collections/saved?tag=&cursor= -> { items, nextCursor }: the signed-in user's saved collections
export const GET = async (req) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        const { searchParams } = new URL(req.url);
        return await listItems(SavedCollection, {
            ownerId: session.user.id,
            viewerId: session.user.id,
            searchParams,
            target: COLLECTIONS,
        });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch saved collections", { status: 500 });
    }
}
