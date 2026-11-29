import SavedPrompt from "@/models/saved.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { listIds } from "@/utils/collections";

// GET /api/saved/ids -> ids of the prompts the signed-in user saved
export const GET = async () => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        return await listIds(SavedPrompt, session.user.id);
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch saved prompts", { status: 500 });
    }
}
