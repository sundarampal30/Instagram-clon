
import multer from "multer";

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "video/mp4",
        "video/webm",
        "video/quicktime",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        return cb(new Error("Only image and video files are allowed"));
    }

    cb(null, true);
};

const storyUpload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024,
    },
});

export default storyUpload;
