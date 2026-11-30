import { model, models } from "mongoose"
import { userItemSchema } from "./userPrompt"

// A user saved a collection for later (private to that user).
const SavedCollection = models.SavedCollection || model("SavedCollection", userItemSchema("collection", "Collection"));

export default SavedCollection
