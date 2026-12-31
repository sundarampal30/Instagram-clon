import Post from "../models/post.model.js";
import { User } from "../models/user.model.js";
import { Comment } from "../models/comment.model.js";
import { createNotification } from "./notification.controller.js";
import cloudinary from "../util/cloudinary.js"; // Apne cloudinary utility ka exact path check karein

// SOCKET.IO EVENT HELPER
const emitPostEvent = (req, event, data) => {
    const io = req.app.get("io");

    if (io) {
        io.emit(event, data);
    }
};

// NOTIFICATION HELPER
const sendPostNotification = async ({
    req,
    receiverId,
    type,
    message,
    postId,
}) => {
    try {
        if (!receiverId || receiverId.toString() === req.id.toString()) {
            return;
        }

        const receiver = await User.findById(receiverId)
            .select("notificationsEnabled");

        if (!receiver || receiver.notificationsEnabled === false) {
            return;
        }

        await createNotification({
            req,
            receiverId: receiverId.toString(),
            type,
            message,
            postId,
        });

    } catch (error) {
        console.error("Post Notification Error:", error);
    }
};

// ========================================
// CREATE POST
// ========================================
export const addNewPost = async (req, res) => {
    try {
        const { caption, location } = req.body;

        if (!req.file) {
            return res.status(400).json({
                message: "Image is required",
                success: false,
            });
        }

        let music = {};

        try {
            music = req.body.music
                ? JSON.parse(req.body.music)
                : {};
        } catch {
            return res.status(400).json({
                message: "Invalid music data",
                success: false,
            });
        }

        const base64 = Buffer.from(req.file.buffer).toString("base64");
        const dataUri = `data:${req.file.mimetype};base64,${base64}`;

        const cloudResponse = await cloudinary.uploader.upload(dataUri, {
            folder: "posts",
            resource_type: "image",
        });

        const post = await Post.create({
            caption: caption || "",
            location: location || "",
            music: {
                title: music.title || "",
                artist: music.artist || "",
                audioUrl: music.audioUrl || "",
            },
            image: cloudResponse.secure_url,
            author: req.id,
        });

        // User ke posts array mein post add karo
        await User.findByIdAndUpdate(req.id, {
            $addToSet: { posts: post._id },
        });

        const populatedPost = await Post.findById(post._id)
            .populate("author", "username profilePicture");

        // REALTIME POST EVENT
        emitPostEvent(req, "newPost", populatedPost);

        return res.status(201).json({
            message: "Post created successfully",
            post: populatedPost,
            success: true,
        });

    } catch (error) {
        console.log("Create Post Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// GET ALL POSTS
// ========================================
export const getAllPost = async (req, res) => {
    try {
        const posts = await Post.find()
            .sort({ createdAt: -1 })
            .populate("author", "username profilePicture")
            .populate({
                path: "comments",
                populate: {
                    path: "author",
                    select: "username profilePicture",
                },
            });

        return res.status(200).json({
            posts,
            success: true,
        });

    } catch (error) {
        console.log("Get All Posts Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// GET USER POSTS
// ========================================
export const getUserPost = async (req, res) => {
    try {
        const userId = req.query.userId || req.id;

        const posts = await Post.find({
            author: userId,
        })
            .sort({ createdAt: -1 })
            .populate("author", "username profilePicture")
            .populate({
                path: "comments",
                populate: {
                    path: "author",
                    select: "username profilePicture",
                },
            });

        return res.status(200).json({
            posts,
            success: true,
        });

    } catch (error) {
        console.log("Get User Posts Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// LIKE POST + LIVE NOTIFICATION
// ========================================
export const likePost = async (req, res) => {
    try {
        const postId = req.params.id;

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found",
                success: false,
            });
        }

        // Duplicate like prevent
        const alreadyLiked = post.likes.some(
            (id) => id.toString() === req.id.toString()
        );

        if (alreadyLiked) {
            return res.status(200).json({
                message: "Post already liked",
                success: true,
                alreadyLiked: true,
            });
        }

        // Atomic update
        const updatedPost = await Post.findOneAndUpdate(
            {
                _id: postId,
                likes: { $ne: req.id },
            },
            {
                $addToSet: { likes: req.id },
            },
            { new: true }
        );

        if (!updatedPost) {
            return res.status(200).json({
                message: "Post already liked",
                success: true,
                alreadyLiked: true,
            });
        }

        const user = await User.findById(req.id)
            .select("username profilePicture");

        // REALTIME LIKE EVENT
        emitPostEvent(req, "postLiked", {
            postId: postId,
            userId: req.id.toString(),
            username: user?.username,
            likesCount: updatedPost.likes.length,
        });

        // NOTIFICATION TO POST OWNER
        await sendPostNotification({
            req,
            receiverId: post.author,
            type: "like",
            message: `${user?.username || "Someone"} liked your post`,
            postId,
        });

        return res.status(200).json({
            message: "Post liked successfully",
            post: updatedPost,
            success: true,
        });

    } catch (error) {
        console.log("Like Post Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// DISLIKE POST + LIVE EVENT
// ========================================
export const dislikePost = async (req, res) => {
    try {
        const postId = req.params.id;

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found",
                success: false,
            });
        }

        const updatedPost = await Post.findByIdAndUpdate(
            postId,
            {
                $pull: { likes: req.id },
            },
            { new: true }
        );

        // REALTIME UNLIKE EVENT
        emitPostEvent(req, "postUnliked", {
            postId,
            userId: req.id.toString(),
            likesCount: updatedPost.likes.length,
        });

        return res.status(200).json({
            message: "Post disliked successfully",
            post: updatedPost,
            success: true,
        });

    } catch (error) {
        console.log("Dislike Post Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// ADD COMMENT + LIVE EVENT + NOTIFICATION
// ========================================
export const addComment = async (req, res) => {
    try {
        const { text } = req.body;
        const postId = req.params.id;

        if (!text || !text.trim()) {
            return res.status(400).json({
                message: "Comment is required",
                success: false,
            });
        }

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found",
                success: false,
            });
        }

        const comment = await Comment.create({
            text: text.trim(),
            author: req.id,
            post: postId,
        });

        // Post ke comments array mein add karo
        await Post.findByIdAndUpdate(postId, {
            $addToSet: { comments: comment._id },
        });

        await comment.populate(
            "author",
            "username profilePicture"
        );

        // REALTIME COMMENT EVENT
        emitPostEvent(req, "newComment", {
            postId,
            comment,
        });

        // NOTIFICATION TO POST OWNER
        await sendPostNotification({
            req,
            receiverId: post.author,
            type: "comment",
            message: `${comment.author?.username || "Someone"} commented on your post`,
            postId,
        });

        return res.status(201).json({
            message: "Comment added successfully",
            comment,
            success: true,
        });

    } catch (error) {
        console.log("Add Comment Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// GET ALL COMMENTS
// ========================================
export const getCommentOfPost = async (req, res) => {
    try {
        const postId = req.params.id;

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found",
                success: false,
            });
        }

        const comments = await Comment.find({
            post: postId,
        })
            .sort({ createdAt: -1 })
            .populate("author", "username profilePicture");

        return res.status(200).json({
            comments,
            success: true,
        });

    } catch (error) {
        console.log("Get Comments Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// DELETE POST
// ========================================
export const deletePost = async (req, res) => {
    try {
        const postId = req.params.id;

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found",
                success: false,
            });
        }

        if (post.author.toString() !== req.id.toString()) {
            return res.status(403).json({
                message: "Unauthorized",
                success: false,
            });
        }

        await Comment.deleteMany({
            post: postId,
        });

        await Post.findByIdAndDelete(postId);

        // User ke posts aur bookmarks se bhi remove karo
        await User.updateMany(
            {},
            {
                $pull: {
                    posts: postId,
                    bookmarks: postId,
                },
            }
        );

        // REALTIME DELETE EVENT
        emitPostEvent(req, "postDeleted", {
            postId,
            authorId: req.id.toString(),
        });

        return res.status(200).json({
            message: "Post deleted successfully",
            success: true,
        });

    } catch (error) {
        console.log("Delete Post Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};


// ========================================
// BOOKMARK / UNBOOKMARK POST
// ========================================
export const bookmarksPost = async (req, res) => {
    try {
        const postId = req.params.id;

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
                success: false,
            });
        }

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: "Post not found",
                success: false,
            });
        }

        const alreadyBookmarked = user.bookmarks.some(
            (id) => id.toString() === postId.toString()
        );

        if (alreadyBookmarked) {
            user.bookmarks.pull(postId);
        } else {
            user.bookmarks.push(postId);
        }

        await user.save();

        return res.status(200).json({
            message: alreadyBookmarked
                ? "Bookmark removed"
                : "Post bookmarked",
            success: true,
            bookmarked: !alreadyBookmarked,
        });

    } catch (error) {
        console.log("Bookmark Post Error:", error);

        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
};