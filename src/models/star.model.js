import { model, models } from "mongoose"
import { userPromptSchema } from "./userPrompt"

// A user starred a prompt. Prompt.starCount holds the running total for ranking.
const Star = models.Star || model("Star", userPromptSchema());

export default Star
