
import multer from "multer";

const storage = multer.memoryStorage();

const storyUpload = multer({
    storage,
    limits: {
        fileSize: 8 * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed"), false);
        }
    },
});

export default storyUpload;
