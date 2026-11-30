// Aggregation stages that join a document's creator (one DB round trip instead of
// populate()'s two). Only the fields cards show are returned.
export const withCreator = [
    {
        $lookup: {
            from: "users",
            localField: "creator",
            foreignField: "_id",
            as: "creator",
            pipeline: [{ $project: { username: 1, email: 1, image: 1 } }],
        },
    },
    { $unwind: { path: "$creator", preserveNullAndEmptyArrays: true } },
];

export const CREATOR_FIELDS = "username email image";
