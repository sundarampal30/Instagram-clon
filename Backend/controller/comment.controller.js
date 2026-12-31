
import { Comment } from "../models/comment.model.js";
import Post from "../models/post.model.js";
// 1. Add Comment
export const addComment = async (req, res) => {
    try {
        const userId = req.id;
        const postId = req.params.postId;
        const { text } = req.body;

        if (!text?.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty",
                success: false
            });
        }

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found",
                success: false
            });
        }

        const comment = await Comment.create({
            post: postId,
            author: userId,
            text: text.trim()
        });

        await comment.populate("author", "username profilePicture");

        return res.status(201).json({
            message: "Comment added successfully",
            comment,
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};


// 2. Get Comments
export const getCommentOfPost = async (req, res) => {
    try {
        const postId = req.params.postId;

        const comments = await Comment.find({
            post: postId,
            parentComment: null
        })
            .populate("author", "username profilePicture")
            .populate("likes", "username profilePicture")
            .populate({
                path: "replies",
                populate: [
                    {
                        path: "author",
                        select: "username profilePicture"
                    },
                    {
                        path: "likes",
                        select: "username"
                    }
                ]
            })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            comments,
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};


// 3. Edit Comment
export const editComment = async (req, res) => {
    try {
        const userId = req.id;
        const commentId = req.params.commentId;
        const { text } = req.body;

        if (!text?.trim()) {
            return res.status(400).json({
                message: "Comment cannot be empty",
                success: false
            });
        }

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                message: "Comment not found",
                success: false
            });
        }

        if (comment.author.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You cannot edit this comment",
                success: false
            });
        }

        comment.text = text.trim();
        await comment.save();

        return res.status(200).json({
            message: "Comment updated successfully",
            comment,
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};


// 4. Delete Comment
export const deleteComment = async (req, res) => {
    try {
        const userId = req.id;
        const commentId = req.params.commentId;

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                message: "Comment not found",
                success: false
            });
        }

        if (comment.author.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You cannot delete this comment",
                success: false
            });
        }

        // Delete replies also
        await Comment.deleteMany({
            parentComment: commentId
        });

        await Comment.findByIdAndDelete(commentId);

        return res.status(200).json({
            message: "Comment deleted successfully",
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};


// 5. Like / Unlike Comment
export const likeComment = async (req, res) => {
    try {
        const userId = req.id;
        const commentId = req.params.commentId;

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                message: "Comment not found",
                success: false
            });
        }

        const alreadyLiked = comment.likes.some(
            id => id.toString() === userId.toString()
        );

        if (alreadyLiked) {
            comment.likes.pull(userId);
        } else {
            comment.likes.push(userId);
        }

        await comment.save();

        return res.status(200).json({
            message: alreadyLiked ? "Like removed" : "Comment liked",
            success: true,
            likes: comment.likes
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};


// 6. Add Reply
export const addReply = async (req, res) => {
    try {
        const userId = req.id;
        const commentId = req.params.commentId;
        const { text } = req.body;

        if (!text?.trim()) {
            return res.status(400).json({
                message: "Reply cannot be empty",
                success: false
            });
        }

        const parent = await Comment.findById(commentId);

        if (!parent || parent.parentComment) {
            return res.status(404).json({
                message: "Parent comment not found",
                success: false
            });
        }

        const reply = await Comment.create({
            post: parent.post,
            author: userId,
            text: text.trim(),
            parentComment: commentId
        });

        parent.replies.push(reply._id);
        await parent.save();

        await reply.populate("author", "username profilePicture");

        return res.status(201).json({
            message: "Reply added successfully",
            reply,
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};


// 7. Edit Reply
export const editReply = async (req, res) => {
    try {
        const userId = req.id;
        const replyId = req.params.replyId;
        const { text } = req.body;

        if (!text?.trim()) {
            return res.status(400).json({
                message: "Reply cannot be empty",
                success: false
            });
        }

        const reply = await Comment.findOne({
            _id: replyId,
            parentComment: { $ne: null }
        });

        if (!reply) {
            return res.status(404).json({
                message: "Reply not found",
                success: false
            });
        }

        if (reply.author.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You cannot edit this reply",
                success: false
            });
        }

        reply.text = text.trim();
        await reply.save();

        return res.status(200).json({
            message: "Reply updated successfully",
            reply,
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};


// 8. Delete Reply
export const deleteReply = async (req, res) => {
    try {
        const userId = req.id;
        const replyId = req.params.replyId;

        const reply = await Comment.findOne({
            _id: replyId,
            parentComment: { $ne: null }
        });

        if (!reply) {
            return res.status(404).json({
                message: "Reply not found",
                success: false
            });
        }

        if (reply.author.toString() !== userId.toString()) {
            return res.status(403).json({
                message: "You cannot delete this reply",
                success: false
            });
        }

        await Comment.findByIdAndDelete(replyId);

        await Comment.findByIdAndUpdate(reply.parentComment, {
            $pull: { replies: replyId }
        });

        return res.status(200).json({
            message: "Reply deleted successfully",
            success: true
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Internal server error",
            success: false
        });
    }
};
