import mongoose, {Schema, model, models} from "mongoose"
import { cleanTagText, parseTagKeys } from "@/utils/tags"
import { VISIBILITIES } from "@/utils/visibility"

const PromptSchema = new Schema({
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    prompt: {
        type: String,
        required: [true, "Prompt is required."]
    },
    tag: {
        type: String,
        required: [true, "Tag is required."]
    },
    // Copy of creator.username so Atlas Search can match on it (it can't search populated refs).
    // Set automatically on save. Usernames never change after sign-up.
    creatorUsername: {
        type: String,
    },
    // "private" prompts are only shown to their creator. Missing = public (older prompts).
    visibility: {
        type: String,
        enum: VISIBILITIES,
        default: "public",
    },
    // Number of users who starred this prompt (kept in step with the Star collection).
    // Feed and search rank by it.
    starCount: {
        type: Number,
        default: 0,
        min: 0,
    },
    // Normalized tags ("#WebDev, #AI" -> ["webdev", "ai"]) for tag suggestions and counts. Set on save.
    tagKeys: {
        type: [String],
    }
}, {timestamps: true});

// profile pages: a user's prompts, newest first
PromptSchema.index({ creator: 1, _id: -1 });
// tag suggestions: prefix match on any of a prompt's tags (multikey index)
PromptSchema.index({ tagKeys: 1 });
// home feed: most starred first, newest first among equals (keyset paging)
PromptSchema.index({ starCount: -1, _id: -1 });

PromptSchema.pre("save", async function () {
    if (this.isNew || this.isModified("tag") || !this.tagKeys?.length) {
        this.tag = cleanTagText(this.tag);
        this.tagKeys = parseTagKeys(this.tag);
    }

    if (!this.isNew && !this.isModified("creator") && this.creatorUsername) return;
    const creator = this.creator
        ? await mongoose.model("User").findById(this.creator, "username").lean()
        : null;
    this.creatorUsername = creator?.username;
});

const Prompt = models.Prompt || model("Prompt", PromptSchema);

export default Prompt
