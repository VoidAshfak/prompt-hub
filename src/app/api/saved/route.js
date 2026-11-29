import SavedPrompt from "@/models/saved.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { listPrompts } from "@/utils/collections";

// GET /api/saved?tag=&cursor= -> { items, nextCursor }: the signed-in user's saved prompts
export const GET = async (req) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    try {
        await connectToDB();
        const { searchParams } = new URL(req.url);
        return await listPrompts(SavedPrompt, { ownerId: session.user.id, viewerId: session.user.id, searchParams });
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch saved prompts", { status: 500 });
    }
}
