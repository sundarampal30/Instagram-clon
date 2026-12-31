import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            required: true,
        },

        profilePicture: {
            type: String,
            default: "",
        },

        bio: {
            type: String,
            default: "",
        },

        gender: {
            type: String,
            enum: ["male", "female"],
        },

        followers: [
            { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        ],

        following: [
            { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        ],

        posts: [
            { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
        ],

        bookmarks: [
            { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
        ],

        blockedUsers: [
            { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        ],

        isPrivate: {
            type: Boolean,
            default: false,
        },

        notificationsEnabled: {
            type: Boolean,
            default: true,
        },

        resetPasswordToken: String,
        resetPasswordExpires: Date,

        // OTP login
        otp: String,
        otpExpiry: Date,
        otpAttempts: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true }
);

export const User =
    mongoose.models.User ||
    mongoose.model("User", userSchema);