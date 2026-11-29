import Star from "@/models/star.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { listIds } from "@/utils/collections";

// GET /api/stars/ids -> ids of the prompts the signed-in user starred
export const GET = async () => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        return await listIds(Star, session.user.id);
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch stars", { status: 500 });
    }
}
