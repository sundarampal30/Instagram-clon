import {Reel} from "../models/reel.model.js";
const emitReel = (req, event, data) => {
    const io = req.app.get("io");
    if (io) io.emit(event, data);
};

// CREATE REEL
export const createReel = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Video required",
            });
        }

        const reel = await Reel.create({
            video: `/uploads/reels/${req.file.filename}`,
            caption: req.body.caption || "",
            author: req.id,
        });

        const populated = await reel.populate(
            "author",
            "username profilePicture"
        );

        emitReel(req, "reel:created", populated);

        res.status(201).json({
            success: true,
            reel: populated,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// GET ALL REELS
export const getReels = async (req, res) => {
    try {
        const reels = await Reel.find()
            .populate("author", "username profilePicture")
            .populate("comments.user", "username profilePicture")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            reels,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// LIKE / UNLIKE
export const toggleReelLike = async (req, res) => {
    try {
        const reel = await Reel.findById(req.params.id);

        if (!reel) {
            return res.status(404).json({
                success: false,
                message: "Reel not found",
            });
        }

        const userId = req.id;

        const liked = reel.likes.some(
            id => id.toString() === userId.toString()
        );

        if (liked) {
            reel.likes.pull(userId);
        } else {
            reel.likes.addToSet(userId);
        }

        await reel.save();

        emitReel(req, "reel:updated", {
            reelId: reel._id,
            likes: reel.likes,
        });

        res.status(200).json({
            success: true,
            likes: reel.likes,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ADD COMMENT
export const addReelComment = async (req, res) => {
    try {
        const { text } = req.body;

        if (!text?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Comment required",
            });
        }

        const reel = await Reel.findById(req.params.id);

        if (!reel) {
            return res.status(404).json({
                success: false,
                message: "Reel not found",
            });
        }

        reel.comments.push({
            user: req.id,
            text: text.trim(),
        });

        await reel.save();

        const updated = await Reel.findById(reel._id)
            .populate("author", "username profilePicture")
            .populate("comments.user", "username profilePicture");

        emitReel(req, "reel:commented", {
            reelId: reel._id,
            comments: updated.comments,
        });

        res.status(200).json({
            success: true,
            comments: updated.comments,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// SAVE / UNSAVE
export const toggleSaveReel = async (req, res) => {
    try {
        const reel = await Reel.findById(req.params.id);

        if (!reel) {
            return res.status(404).json({
                success: false,
                message: "Reel not found",
            });
        }

        const userId = req.id;

        const saved = reel.savedBy.some(
            id => id.toString() === userId.toString()
        );

        if (saved) {
            reel.savedBy.pull(userId);
        } else {
            reel.savedBy.addToSet(userId);
        }

        await reel.save();

        emitReel(req, "reel:saved", {
            reelId: reel._id,
            savedBy: reel.savedBy,
        });

        res.status(200).json({
            success: true,
            savedBy: reel.savedBy,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// ADD VIEW
export const viewReel = async (req, res) => {
    try {
        const reel = await Reel.findById(req.params.id);

        if (!reel) {
            return res.status(404).json({
                success: false,
                message: "Reel not found",
            });
        }

        reel.views.addToSet(req.id);
        await reel.save();

        emitReel(req, "reel:viewed", {
            reelId: reel._id,
            views: reel.views.length,
        });

        res.status(200).json({
            success: true,
            views: reel.views.length,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// SHARE
export const shareReel = async (req, res) => {
    try {
        const reel = await Reel.findByIdAndUpdate(
            req.params.id,
            { $inc: { shares: 1 } },
            { new: true }
        );

        if (!reel) {
            return res.status(404).json({
                success: false,
                message: "Reel not found",
            });
        }

        emitReel(req, "reel:shared", {
            reelId: reel._id,
            shares: reel.shares,
        });

        res.status(200).json({
            success: true,
            shares: reel.shares,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// DELETE REEL
export const deleteReel = async (req, res) => {
    try {
        const reel = await Reel.findById(req.params.id);

        if (!reel) {
            return res.status(404).json({
                success: false,
                message: "Reel not found",
            });
        }

        if (reel.author.toString() !== req.id.toString()) {
            return res.status(403).json({
                success: false,
                message: "Not authorized",
            });
        }

        await reel.deleteOne();

        emitReel(req, "reel:deleted", {
            reelId: req.params.id,
        });

        res.status(200).json({
            success: true,
            message: "Reel deleted",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
