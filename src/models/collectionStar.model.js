import { model, models } from "mongoose"
import { userItemSchema } from "./userPrompt"

// A user starred a collection. Collection.starCount holds the running total for ranking.
const CollectionStar = models.CollectionStar || model("CollectionStar", userItemSchema("collection", "Collection"));

export default CollectionStar
