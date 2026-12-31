import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import upload from "../middlewares/multer.js";
import {
    createStory,
    deleteStory,
    getStories,
    highlightStory,
    replyStory,
    viewStory,
} from "../controller/story.controller.js";

const router = express.Router();

router.get("/", isAuthenticated, getStories);
router.get("/all", isAuthenticated, getStories);
router.post("/create", isAuthenticated, upload.single("media"), createStory);
router.post("/:id/view", isAuthenticated, viewStory);
router.post("/:id/reply", isAuthenticated, replyStory);
router.post("/:id/highlight", isAuthenticated, highlightStory);
router.delete("/:id", isAuthenticated, deleteStory);

export default router;