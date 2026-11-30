import SavedCollection from "@/models/savedCollection.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, setMembership } from "@/utils/collections";

// PUT /api/collections/saved/:collectionId -> save; DELETE -> unsave. Both idempotent. -> { saved }
const toggle = (on) => async (req, { params }) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    const { collectionId } = await params;

    try {
        await connectToDB();
        const error = await setMembership(SavedCollection, {
            userId: session.user.id,
            promptId: collectionId,
            on,
            target: COLLECTIONS,
        });
        return error ?? Response.json({ saved: on });
    } catch (error) {
        console.error(error);
        return new Response("Failed to update saved collection", { status: 500 });
    }
};

export const PUT = toggle(true);
export const DELETE = toggle(false);
