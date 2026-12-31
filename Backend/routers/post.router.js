
import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import upload from "../middlewares/multer.js";

import {
    addNewPost,
    getAllPost,
    getUserPost,
    likePost,
    dislikePost,
    addComment,
    getCommentOfPost,
    deletePost,
    bookmarksPost,
} from "../controller/post.controller.js";

const router = express.Router();

// CREATE POST
router.route("/addpost")
    .post(isAuthenticated, upload.single("image"), addNewPost);

// GET ALL POSTS
router.route("/all")
    .get(isAuthenticated, getAllPost);

// GET USER POSTS
router.route("/userpost/all")
    .get(isAuthenticated, getUserPost);

// LIKE POST
router.route("/:id/like")
    .get(isAuthenticated, likePost);

// DISLIKE POST
router.route("/:id/dislike")
    .get(isAuthenticated, dislikePost);

// ADD COMMENT
router.route("/:id/comment")
    .post(isAuthenticated, addComment);

// GET ALL COMMENTS
router.route("/:id/comment/all")
    .get(isAuthenticated, getCommentOfPost);

// DELETE POST
router.route("/delete/:id")
    .post(isAuthenticated, deletePost);

// BOOKMARK POST
router.route("/:id/bookmarks")
    .post(isAuthenticated, bookmarksPost);

export default router;
