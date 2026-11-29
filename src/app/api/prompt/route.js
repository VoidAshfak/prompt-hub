import Prompt from "@/models/prompt.model";
import User from "@/models/user.model";
import { connectToDB } from "@/utils/db";

export const GET = async (req, res) => {
    try {
        await connectToDB();
        const prompts = await Prompt.find({}).populate("creator");

        return new Response(JSON.stringify(prompts), {
            status: 200
        })
    } catch (error) {
        console.error(error);
        return new Response("Failed to fetch prompts", {status: 500})
    }
}