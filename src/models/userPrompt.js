import { Schema } from "mongoose"

// Shape shared by Star and SavedPrompt: one document per (user, prompt).
// Separate collections (not arrays on User) so they scale and page cheaply.
export const userPromptSchema = () => {
    const schema = new Schema({
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        prompt: { type: Schema.Types.ObjectId, ref: "Prompt", required: true },
    }, { timestamps: { createdAt: true, updatedAt: false } });

    // no duplicates; also answers "has this user starred/saved this prompt?"
    schema.index({ user: 1, prompt: 1 }, { unique: true });
    // a user's list, newest first, keyset paging on _id
    schema.index({ user: 1, _id: -1 });
    // cleanup when a prompt is deleted
    schema.index({ prompt: 1 });
    return schema;
};
