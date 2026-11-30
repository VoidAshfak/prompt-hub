import mongoose, { Schema, model, models } from "mongoose"
import { cleanTagText, parseTagKeys } from "@/utils/tags"
import { VISIBILITIES } from "@/utils/visibility"
import { COLLECTION_LIMITS } from "@/utils/collectionInput"

// One flashcard. The prompt text is stored in the card (not a reference to a Prompt),
// so a collection's versions/steps don't flood the feed and can't break when a prompt
// is edited or deleted.
const CardSchema = new Schema({
    title: { type: String, trim: true, maxlength: COLLECTION_LIMITS.cardTitle, default: "" },
    prompt: { type: String, required: true, maxlength: COLLECTION_LIMITS.cardPrompt },
});

const CollectionSchema = new Schema({
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    // same as Prompt.creatorUsername
    creatorUsername: String,
    title: {
        type: String,
        required: [true, "Title is required."],
        trim: true,
        maxlength: COLLECTION_LIMITS.title,
    },
    description: { type: String, trim: true, maxlength: COLLECTION_LIMITS.description, default: "" },
    // "workflow" (steps in order) or "versions" (variations of one prompt)
    kind: { type: String, enum: ["workflow", "versions"], default: "workflow" },
    tag: { type: String, default: "" },
    tagKeys: { type: [String] },
    visibility: { type: String, enum: VISIBILITIES, default: "public" },
    // users who starred it (kept in step with the CollectionStar collection); ranks the shelf
    starCount: { type: Number, default: 0, min: 0 },
    cards: {
        type: [CardSchema],
        validate: {
            validator: (cards) => cards.length >= COLLECTION_LIMITS.minCards && cards.length <= COLLECTION_LIMITS.maxCards,
            message: `A collection needs ${COLLECTION_LIMITS.minCards} to ${COLLECTION_LIMITS.maxCards} cards.`,
        },
    },
}, { timestamps: true });

// profile Collections tab: a user's collections, newest first
CollectionSchema.index({ creator: 1, _id: -1 });
// home shelf: most starred first, newest first among equals (keyset paging)
CollectionSchema.index({ starCount: -1, _id: -1 });
// tag filter and tag counts
CollectionSchema.index({ tagKeys: 1 });

CollectionSchema.pre("save", async function () {
    if (this.isNew || this.isModified("tag")) {
        this.tag = cleanTagText(this.tag);
        this.tagKeys = parseTagKeys(this.tag);
    }

    if (!this.isNew && !this.isModified("creator") && this.creatorUsername) return;
    const creator = await mongoose.model("User").findById(this.creator, "username").lean();
    this.creatorUsername = creator?.username;
});

const Collection = models.Collection || model("Collection", CollectionSchema);

export default Collection
