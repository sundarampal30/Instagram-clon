
import express from "express";

import isAuthenticated from "../middlewares/isAuthenticated.js";
import reelUpload from "../middlewares/reelUpload.js";

import {
    createReel,
    getReels,
    toggleReelLike,
    addReelComment,
    toggleSaveReel,
    viewReel,
    shareReel,
    deleteReel,
} from "../controller/reel.controller.js";

const router = express.Router();

router.get("/", isAuthenticated, getReels);

router.post(
    "/create",
    isAuthenticated,
    reelUpload.single("video"),
    createReel
);

router.post("/:id/like", isAuthenticated, toggleReelLike);
router.post("/:id/comment", isAuthenticated, addReelComment);
router.post("/:id/save", isAuthenticated, toggleSaveReel);
router.post("/:id/view", isAuthenticated, viewReel);
router.post("/:id/share", isAuthenticated, shareReel);
router.delete("/:id", isAuthenticated, deleteReel);

export default router;
