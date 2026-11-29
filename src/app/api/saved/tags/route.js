import SavedPrompt from "@/models/saved.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { listTags } from "@/utils/collections";

// GET /api/saved/tags -> [{ tag, count }] across the signed-in user's saved prompts
export const GET = async () => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        return await listTags(SavedPrompt, { ownerId: session.user.id, viewerId: session.user.id });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch tags", { status: 500 });
    }
}
