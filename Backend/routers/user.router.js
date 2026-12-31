import express from "express";
import rateLimit from "express-rate-limit";
import {
    register,
    login,
    logout,
    getprofile,
    editprofile,
    getSuggestUsers,
    searchUsers,
    followOrUnfollow,
    blockOrUnblock,
    getBlockedUsers,
    forgotPassword,
    resetPassword,
    changePassword,
    updateSettings,
    deleteAccount,
    sendOtp,
    verifyOtp,
} from "../controller/user.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import upload from "../middlewares/multer.js";

const router = express.Router();

// OTP requests ko limit karne ke liye
const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 min
    max: 10,
    message: {
        success: false,
        message: "Too many requests, try again later.",
    },
});

// Auth (public)
router.post("/register", register);
router.post("/login", login);
router.get("/logout", logout);

// OTP login (public)
router.post("/send-otp", otpLimiter, sendOtp);
router.post("/verify-otp", otpLimiter, verifyOtp);

// Password
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

// Static paths pehle
router.get("/suggested", isAuthenticated, getSuggestUsers);
router.get("/search", isAuthenticated, searchUsers);
router.get("/blocked", isAuthenticated, getBlockedUsers);
router.post("/block/:id", isAuthenticated, blockOrUnblock);
router.post("/profile/edit", isAuthenticated, upload.single("profilePicture"), editprofile);
router.post("/change-password", isAuthenticated, changePassword);
router.post("/settings", isAuthenticated, updateSettings);
router.delete("/delete-account", isAuthenticated, deleteAccount);
router.post("/followorunfollow/:id", isAuthenticated, followOrUnfollow);

// Dynamic route sabse last mein
router.get("/:id/profile", isAuthenticated, getprofile);

export default router;