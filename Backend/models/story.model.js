import mongoose from "mongoose";

const musicSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            trim: true,
            default: "",
        },
        artist: {
            type: String,
            trim: true,
            default: "",
        },
        audioUrl: {
            type: String,
            default: "",
        },
        thumbnail: {
            type: String,
            default: "",
        },
        duration: {
            type: Number,
            default: 20,
        },
        startTime: {
            type: Number,
            default: 0,
        },
    },
    { _id: false }
);

const storySchema = new mongoose.Schema(
    {
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        image: {
            type: String,
            required: true,
        },

        mediaType: {
            type: String,
            enum: ["image", "video"],
            default: "image",
        },

        caption: {
            type: String,
            default: "",
            maxlength: 200,
        },

        music: {
            type: musicSchema,
            default: () => ({}),
        },

        viewers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],

        archived: {
            type: Boolean,
            default: false,
        },

        isHighlight: {
            type: Boolean,
            default: false,
        },

        expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
            required: true,
        },
    },
    { timestamps: true }
);

storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Story = mongoose.model("Story", storySchema);

export default Story;