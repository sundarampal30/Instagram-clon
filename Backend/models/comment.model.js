
import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
    {
        // Comment Text
        text: {
            type: String,
            required: true,
            trim: true
        },

        // Comment Author
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Post Reference
        post: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Post",
            required: true
        },

        // Comment Likes
        likes: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],

        // Parent Comment (Reply System)
        parentComment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Comment",
            default: null
        },

        // All Replies
        replies: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Comment"
            }
        ]
    },
    {
        timestamps: true
    }
);

// Create Comment Model
export const Comment = mongoose.model("Comment", commentSchema);
