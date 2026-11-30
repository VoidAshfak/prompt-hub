import CollectionStar from "@/models/collectionStar.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, listIds } from "@/utils/collections";

// GET /api/collections/stars/ids -> ids of the collections the signed-in user starred
export const GET = async () => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        return await listIds(CollectionStar, session.user.id, COLLECTIONS);
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch stars", { status: 500 });
    }
}
