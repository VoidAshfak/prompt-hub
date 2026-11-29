import { isValidObjectId } from "mongoose";
import Prompt from "@/models/prompt.model";
import { connectToDB } from "@/utils/db";
import { auth } from "@/utils/auth";
import Star from "@/models/star.model";
import SavedPrompt from "@/models/saved.model";
import { canView, normalizeVisibility } from "@/utils/visibility";

export const GET = async (req, { params }) => {
    const { id } = await params
    try {
        await connectToDB();

        if (!isValidObjectId(id)) return new Response("Prompt not found", { status: 404 })

        const prompt = await Prompt.findById(id).populate("creator");

        // private prompts look like missing ones to everyone but their creator
        if (!prompt || !canView(prompt, (await auth())?.user?.id)) {
            return new Response("Prompt not found", { status: 404 })
        }

        return new Response(JSON.stringify(prompt), {
            status: 200
        })
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch prompt", { status: 500 })
    }
}

export const PATCH = async (req, { params }) => {
    const { id } = await params

    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

    try {
        const { prompt, tag, visibility } = await req.json();

        await connectToDB();

        const existingPrompt = await Prompt.findById(id);

        if (!existingPrompt) return new Response("Prompt not found", { status: 404 })

        if (existingPrompt.creator?.toString() !== session.user.id) {
            return new Response("Forbidden", { status: 403 })
        }

        existingPrompt.prompt = prompt;
        existingPrompt.tag = tag;
        if (visibility !== undefined) existingPrompt.visibility = normalizeVisibility(visibility);

        await existingPrompt.save();

        return new Response("Successfully updated prompt", {
            status: 200
        })
    } catch (error) {
        console.error(error);
        return new Response("Failed to update prompt", { status: 500 })
    }
}

export const DELETE = async (req, { params }) => {
    const { id } = await params

    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

    try {
        await connectToDB();

        const existingPrompt = await Prompt.findById(id);

        if (!existingPrompt) return new Response("Prompt not found", { status: 404 })

        if (existingPrompt.creator?.toString() !== session.user.id) {
            return new Response("Forbidden", { status: 403 })
        }

        await existingPrompt.deleteOne();
        await Promise.all([
            Star.deleteMany({ prompt: existingPrompt._id }),
            SavedPrompt.deleteMany({ prompt: existingPrompt._id }),
        ]);

        return new Response("Prompt deleted successfully", {
            status: 200
        })
    } catch (error) {
        console.error(error);
        return new Response("Failed to delete prompt", { status: 500 })
    }
}
