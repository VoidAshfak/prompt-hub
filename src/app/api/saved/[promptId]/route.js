import SavedPrompt from "@/models/saved.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { setMembership } from "@/utils/collections";

// PUT /api/saved/:promptId -> save; DELETE -> unsave. Both idempotent. -> { saved }
const toggle = (on) => async (req, { params }) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    const { promptId } = await params;

    try {
        await connectToDB();
        const error = await setMembership(SavedPrompt, { userId: session.user.id, promptId, on });
        return error ?? Response.json({ saved: on });
    } catch (error) {
        console.error(error);
        return new Response("Failed to update saved prompt", { status: 500 });
    }
};

export const PUT = toggle(true);
export const DELETE = toggle(false);
