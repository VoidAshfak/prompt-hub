import Prompt from "@/models/prompt.model";
import Star from "@/models/star.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { setMembership, updateStarCount } from "@/utils/collections";

// PUT /api/stars/:promptId -> star; DELETE -> unstar. Both idempotent.
// -> { starred, starCount }
const toggle = (on) => async (req, { params }) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
    const { promptId } = await params;

    try {
        await connectToDB();
        const error = await setMembership(Star, {
            userId: session.user.id,
            promptId,
            on,
            onChange: updateStarCount,
        });
        if (error) return error;

        const prompt = await Prompt.findById(promptId, { starCount: 1 }).lean();
        return Response.json({ starred: on, starCount: prompt?.starCount ?? 0 });
    } catch (error) {
        console.error(error);
        return new Response("Failed to update star", { status: 500 });
    }
};

export const PUT = toggle(true);
export const DELETE = toggle(false);
