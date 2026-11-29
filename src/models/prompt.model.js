import mongoose, {Schema, model, models} from "mongoose"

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
    }
}, {timestamps: true});

// profile pages: a user's prompts, newest first
PromptSchema.index({ creator: 1, _id: -1 });

PromptSchema.pre("save", async function () {
    if (!this.isNew && !this.isModified("creator") && this.creatorUsername) return;
    const creator = this.creator
        ? await mongoose.model("User").findById(this.creator, "username").lean()
        : null;
    this.creatorUsername = creator?.username;
});

const Prompt = models.Prompt || model("Prompt", PromptSchema);

export default Prompt
