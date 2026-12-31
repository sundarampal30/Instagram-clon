import Story from "../models/story.model.js";
import cloudinary from "../util/cloudinary.js";
const uploadToCloudinary = (file) => {
    if (file.path) {
        return cloudinary.uploader.upload(file.path, {
            resource_type: file.mimetype.startsWith("video/") ? "video" : "image",
            folder: "stories",
        });
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: file.mimetype.startsWith("video/") ? "video" : "image",
                folder: "stories",
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );
        stream.end(file.buffer);
    });
};

export const createStory = async (req, res) => {
    try {
        const userId = req.id;
        if (!userId) {
            return res.status(401).json({ success: false, message: "Unauthorized user" });
        }

        if (!req.file) {
            return res.status(400).json({ success: false, message: "Media file required" });
        }

        const uploadRes = await uploadToCloudinary(req.file);

        let music = null;
        if (req.body?.music) {
            try {
                music =
                    typeof req.body.music === "string"
                        ? JSON.parse(req.body.music)
                        : req.body.music;
            } catch {
                music = null;
            }
        }

        const story = await Story.create({
            author: userId,
            image: uploadRes.secure_url,
            mediaType: req.file.mimetype.startsWith("video/") ? "video" : "image",
            caption: (req.body?.caption || "").trim(),
            music,
        });

        return res.status(201).json({
            success: true,
            message: "Story shared",
            story,
        });
    } catch (error) {
        console.error("createStory error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Internal server error",
        });
    }
};

export const getStories = async (req, res) => {
    try {
        const currentUserId = req.id;
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

        const stories = await Story.find({ createdAt: { $gte: since } })
            .sort({ createdAt: 1 })
            .populate("author", "username profilePicture")
            .populate("viewers", "username profilePicture");

        const map = new Map();
        for (const s of stories) {
            if (!s.author?._id) continue;
            const key = String(s.author._id);
            const isOwn = key === String(currentUserId);
            const seen =
                isOwn ||
                s.viewers.some((v) => String(v._id || v) === String(currentUserId));

            if (!map.has(key)) {
                map.set(key, {
                    author: s.author,
                    isOwn,
                    hasUnseen: !seen,
                    stories: [],
                });
            }

            const group = map.get(key);
            if (!seen) group.hasUnseen = true;

            group.stories.push({
                _id: s._id,
                image: s.image,
                mediaType: s.mediaType,
                caption: s.caption,
                music: s.music,
                createdAt: s.createdAt,
                isHighlight: Boolean(s.isHighlight),
                seen,
                viewCount: s.viewers.length,
                viewers: isOwn ? s.viewers : [],
            });
        }

        const groups = Array.from(map.values()).sort((a, b) =>
            a.isOwn === b.isOwn ? 0 : a.isOwn ? -1 : 1
        );

        return res.status(200).json({ success: true, stories: groups });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const viewStory = async (req, res) => {
    try {
        const story = await Story.findByIdAndUpdate(
            req.params.id,
            { $addToSet: { viewers: req.id } },
            { new: true }
        );
        if (!story) {
            return res.status(404).json({ success: false, message: "Story not found" });
        }
        return res.status(200).json({ success: true, viewCount: story.viewers.length });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const replyStory = async (req, res) => {
    try {
        const { message } = req.body;
        if (!message?.trim()) {
            return res.status(400).json({ success: false, message: "Message required" });
        }

        const story = await Story.findById(req.params.id);
        if (!story) {
            return res.status(404).json({ success: false, message: "Story not found" });
        }

        return res.status(200).json({ success: true, message: "Reply sent" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const highlightStory = async (req, res) => {
    try {
        const story = await Story.findOneAndUpdate(
            { _id: req.params.id, author: req.id },
            { $set: { isHighlight: true } },
            { new: true }
        );
        if (!story) {
            return res.status(404).json({ success: false, message: "Story not found" });
        }
        return res.status(200).json({ success: true, message: "Added to Highlight", story });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteStory = async (req, res) => {
    try {
        const deleted = await Story.findOneAndDelete({
            _id: req.params.id,
            author: req.id,
        });
        if (!deleted) {
            return res.status(404).json({ success: false, message: "Story not found" });
        }
        return res.status(200).json({ success: true, message: "Story deleted" });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};