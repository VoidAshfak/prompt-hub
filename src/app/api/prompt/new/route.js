import { connectToDB } from "@/utils/db"
import { auth } from "@/utils/auth";
import Prompt from "@/models/prompt.model";
import { normalizeVisibility } from "@/utils/visibility";

export const POST = async (req) => {
    const session = await auth();
    if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });

    try {
        const { prompt, tag, visibility } = await req.json();

        await connectToDB();

        // creator always comes from the session, never from the request body
        const promptCreated = await Prompt.create({
            creator: session.user.id,
            prompt,
            tag,
            visibility: normalizeVisibility(visibility),
        })

        return new Response(JSON.stringify(promptCreated), {
            status: 201
        })

    } catch (error) {
        console.error(error);
        return new Response("Failed to create a new prompt", {status: 500});
    }
}
