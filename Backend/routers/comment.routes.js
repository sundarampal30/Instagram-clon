
import express from "express";

import isAuthenticated from "../middlewares/isAuthenticated.js";

import {
    addComment,
    getCommentOfPost,
    editComment,
    deleteComment,
    likeComment,
    addReply,
    editReply,
    deleteReply
} from "../controller/comment.controller.js";

const router = express.Router();

// 1. Add Comment
router.route("/:postId")
    .post(isAuthenticated, addComment);

// 2. Get All Comments
router.route("/:postId")
    .get(isAuthenticated, getCommentOfPost);

// 3. Edit Comment
router.route("/:commentId")
    .put(isAuthenticated, editComment);

// 4. Delete Comment
router.route("/:commentId")
    .delete(isAuthenticated, deleteComment);

// 5. Like / Unlike Comment
router.route("/:commentId/like")
    .post(isAuthenticated, likeComment);

// 6. Add Reply
router.route("/:commentId/reply")
    .post(isAuthenticated, addReply);

// 7. Edit Reply
router.route("/reply/:replyId")
    .put(isAuthenticated, editReply);

// 8. Delete Reply
router.route("/reply/:replyId")
    .delete(isAuthenticated, deleteReply);

export default router;
