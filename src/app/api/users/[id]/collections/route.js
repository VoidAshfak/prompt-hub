import { isValidObjectId } from "mongoose";
import Collection from "@/models/collection.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { CREATOR_FIELDS } from "@/utils/creator";
import { PUBLIC_FILTER } from "@/utils/visibility";

// GET /api/users/:id/collections -> the user's collections, newest first.
// Their private ones are included only on their own profile.
export const GET = async (req, { params }) => {
    const { id } = await params;
    if (!isValidObjectId(id)) return new Response("User not found", { status: 404 });

    try {
        const isOwner = (await auth())?.user?.id === id;
        await connectToDB();

        const collections = await Collection.find({ creator: id, ...(isOwner ? {} : PUBLIC_FILTER) })
            .sort({ _id: -1 })
            .limit(100)
            .populate("creator", CREATOR_FIELDS);

        return Response.json(collections);
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch collections", { status: 500 });
    }
};
