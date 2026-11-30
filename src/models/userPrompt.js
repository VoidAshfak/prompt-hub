import { Schema } from "mongoose"

// Shape shared by Star, SavedPrompt, CollectionStar and SavedCollection: one document
// per (user, item). Separate collections (not arrays on User) so they scale and page cheaply.
// `field`/`ref`: the item, e.g. "prompt"/"Prompt" or "collection"/"Collection".
export const userItemSchema = (field, ref) => {
    const schema = new Schema({
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        [field]: { type: Schema.Types.ObjectId, ref, required: true },
    }, { timestamps: { createdAt: true, updatedAt: false } });

    // no duplicates; also answers "has this user starred/saved this item?"
    schema.index({ user: 1, [field]: 1 }, { unique: true });
    // a user's list, newest first, keyset paging on _id
    schema.index({ user: 1, _id: -1 });
    // cleanup when the item is deleted
    schema.index({ [field]: 1 });
    return schema;
};

export const userPromptSchema = () => userItemSchema("prompt", "Prompt");
