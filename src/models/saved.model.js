import { model, models } from "mongoose"
import { userPromptSchema } from "./userPrompt"

// A user saved a prompt for later (private to that user).
const SavedPrompt = models.SavedPrompt || model("SavedPrompt", userPromptSchema());

export default SavedPrompt
