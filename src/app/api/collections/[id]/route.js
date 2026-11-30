import { isValidObjectId } from "mongoose";
import Collection from "@/models/collection.model";
import CollectionStar from "@/models/collectionStar.model";
import SavedCollection from "@/models/savedCollection.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import { CREATOR_FIELDS } from "@/utils/creator";
import { canView, normalizeVisibility } from "@/utils/visibility";
import { parseCollectionInput } from "@/utils/collectionInput";

const notFound = () => new Response("Collection not found", { status: 404 });

// GET /api/collections/:id (someone else's private collection answers 404)
export const GET = async (req, { params }) => {
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    try {
        await connectToDB();
        const collection = await Collection.findById(id).populate("creator", CREATOR_FIELDS);
        if (!collection || !canView(collection, (await auth())?.user?.id)) return notFound();
        return Response.json(collection);
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch the collection", { status: 500 });
    }
};

// owner-only: loads the collection, or returns the error response
const loadOwned = async (id) => {
    const session = await auth();
    if (!session?.user?.id) return { response: new Response("Unauthorized", { status: 401 }) };
    if (!isValidObjectId(id)) return { response: notFound() };

    await connectToDB();
    const collection = await Collection.findById(id);
    if (!collection) return { response: notFound() };
    if (String(collection.creator) !== session.user.id) return { response: new Response("Forbidden", { status: 403 }) };
    return { collection };
};

// PATCH /api/collections/:id  same body as POST /api/collections
export const PATCH = async (req, { params }) => {
    const { id } = await params;
    try {
        const { collection, response } = await loadOwned(id);
        if (response) return response;

        const body = await req.json();
        const { value, error } = parseCollectionInput(body);
        if (error) return new Response(error, { status: 400 });

        collection.set(value);
        if (body.visibility !== undefined) collection.visibility = normalizeVisibility(body.visibility);
        await collection.save();

        return Response.json(collection);
    } catch (error) {
        console.error(error);
        return new Response("Failed to update the collection", { status: 500 });
    }
};

export const DELETE = async (req, { params }) => {
    const { id } = await params;
    try {
        const { collection, response } = await loadOwned(id);
        if (response) return response;

        await collection.deleteOne();
        // its stars and saves go with it
        await Promise.all([
            CollectionStar.deleteMany({ collection: collection._id }),
            SavedCollection.deleteMany({ collection: collection._id }),
        ]);
        return new Response("Collection deleted", { status: 200 });
    } catch (error) {
        console.error(error);
        return new Response("Failed to delete the collection", { status: 500 });
    }
};
