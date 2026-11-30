import Collection from "@/models/collection.model";
import CollectionStar from "@/models/collectionStar.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { COLLECTIONS, setMembership, updateCollectionStarCount } from "@/utils/collections";

// PUT /api/collections/stars/:collectionId -> star; DELETE -> unstar. Both idempotent.
// -> { starred, starCount }
const toggle = (on) => async (req, { params }) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    const { collectionId } = await params;

    try {
        await connectToDB();
        const error = await setMembership(CollectionStar, {
            userId: session.user.id,
            promptId: collectionId,
            on,
            onChange: updateCollectionStarCount,
            target: COLLECTIONS,
        });
        if (error) return error;

        const collection = await Collection.findById(collectionId, { starCount: 1 }).lean();
        return Response.json({ starred: on, starCount: collection?.starCount ?? 0 });
    } catch (error) {
        console.error(error);
        return new Response("Failed to update star", { status: 500 });
    }
};

export const PUT = toggle(true);
export const DELETE = toggle(false);
