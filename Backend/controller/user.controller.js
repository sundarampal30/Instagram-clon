import {
    createNotification,
} from "./notification.controller.js";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import mongoose from "mongoose";

import { User } from "../models/user.model.js";
import sendEmail from "../util/sendEmail.js";
import cloudinary from "../util/cloudinary.js";
import Post from "../models/post.model.js";
import { Comment } from "../models/comment.model.js";

const isProd = process.env.NODE_ENV === "production";

const cookieOptions = {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 1 * 24 * 60 * 60 * 1000,
};

const normalizeEmail = (email) =>
    String(email).toLowerCase().trim();

// REGISTER
export const register = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                message: "Something is missing, please check!",
                success: false,
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters.",
                success: false,
            });
        }

        const cleanEmail = normalizeEmail(email);
        const cleanUsername = username.trim();

        const existing = await User.findOne({
            email: cleanEmail,
        });

        if (existing) {
            return res.status(409).json({
                message: "Email already exists, try a different one.",
                success: false,
            });
        }

        const usernameTaken = await User.findOne({
            username: cleanUsername,
        });

        if (usernameTaken) {
            return res.status(409).json({
                message: "Username already taken.",
                success: false,
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            username: cleanUsername,
            email: cleanEmail,
            password: hashedPassword,
        });

        return res.status(201).json({
            message: "Account created successfully.",
            success: true,
        });

    } catch (error) {
        console.log(error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Username or email already exists.",
                success: false,
            });
        }

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Something is missing, please check!",
                success: false,
            });
        }

        const user = await User.findOne({
            email: normalizeEmail(email),
        });

        if (!user) {
            return res.status(401).json({
                message: "Incorrect email or password",
                success: false,
            });
        }

        const isPasswordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordMatch) {
            return res.status(401).json({
                message: "Incorrect email or password",
                success: false,
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.SECRET_KEY,
            { expiresIn: "1d" }
        );

        const populatedPosts = await Promise.all(
            user.posts.map(async (postId) => {
                const post = await Post.findById(postId);

                if (post && post.author.equals(user._id)) {
                    return post;
                }

                return null;
            })
        );

        const posts = populatedPosts.filter(Boolean);

        const safeUser = {
            _id: user._id,
            username: user.username,
            email: user.email,
            profilePicture: user.profilePicture,
            bio: user.bio,
            followers: user.followers,
            following: user.following,
            posts,
            isPrivate: user.isPrivate,
            notificationsEnabled: user.notificationsEnabled,
        };

        return res
            .cookie("token", token, cookieOptions)
            .status(200)
            .json({
                message: `Welcome back ${user.username}`,
                success: true,
                user: safeUser,
            });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// SEND OTP (login ke liye)
export const sendOtp = async (req, res) => {
    const genericResponse = {
        message: "If this email is registered, an OTP has been sent.",
        success: true,
    };

    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required.",
                success: false,
            });
        }

        const user = await User.findOne({
            email: normalizeEmail(email),
        });

        if (!user) {
            return res.status(200).json(genericResponse);
        }

        const otp = crypto.randomInt(100000, 1000000).toString();

        user.otp = await bcrypt.hash(otp, 10);
        user.otpExpiry = Date.now() + 5 * 60 * 1000;
        user.otpAttempts = 0;

        await user.save();

        try {
            await sendEmail({
                to: user.email,
                subject: "Your login OTP",
                html: `
                    <p>Hi ${user.username},</p>
                    <p>Aapka login OTP hai: <b style="font-size:20px">${otp}</b></p>
                    <p>Ye OTP 5 minute tak valid hai. Kisi ke saath share mat karo.</p>
                `,
            });
        } catch (mailError) {
            user.otp = undefined;
            user.otpExpiry = undefined;

            await user.save();

            console.log(mailError);

            return res.status(500).json({
                message: "Could not send OTP. Try again later.",
                success: false,
            });
        }

        return res.status(200).json(genericResponse);

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// VERIFY OTP (login)
export const verifyOtp = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and OTP are required.",
                success: false,
            });
        }

        const user = await User.findOne({
            email: normalizeEmail(email),
        });

        if (!user || !user.otp || !user.otpExpiry) {
            return res.status(400).json({
                message: "Invalid or expired OTP.",
                success: false,
            });
        }

        if (user.otpExpiry < Date.now()) {
            user.otp = undefined;
            user.otpExpiry = undefined;
            user.otpAttempts = 0;

            await user.save();

            return res.status(400).json({
                message: "OTP expired, please request a new one.",
                success: false,
            });
        }

        if (user.otpAttempts >= 5) {
            user.otp = undefined;
            user.otpExpiry = undefined;
            user.otpAttempts = 0;

            await user.save();

            return res.status(429).json({
                message: "Too many attempts, please request a new OTP.",
                success: false,
            });
        }

        const isMatch = await bcrypt.compare(
            String(otp),
            user.otp
        );

        if (!isMatch) {
            user.otpAttempts += 1;

            await user.save();

            return res.status(400).json({
                message: "Invalid OTP.",
                success: false,
            });
        }

        // OTP sahi hai, ek baar use hone ke baad clear
        user.otp = undefined;
        user.otpExpiry = undefined;
        user.otpAttempts = 0;

        await user.save();

        const token = jwt.sign(
            { userId: user._id },
            process.env.SECRET_KEY,
            { expiresIn: "1d" }
        );

        const populatedPosts = await Promise.all(
            user.posts.map(async (postId) => {
                const post = await Post.findById(postId);

                if (post && post.author.equals(user._id)) {
                    return post;
                }

                return null;
            })
        );

        const posts = populatedPosts.filter(Boolean);

        const safeUser = {
            _id: user._id,
            username: user.username,
            email: user.email,
            profilePicture: user.profilePicture,
            bio: user.bio,
            followers: user.followers,
            following: user.following,
            posts,
            isPrivate: user.isPrivate,
            notificationsEnabled: user.notificationsEnabled,
        };

        return res
            .cookie("token", token, cookieOptions)
            .status(200)
            .json({
                message: `Welcome back ${user.username}`,
                success: true,
                user: safeUser,
            });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// LOGOUT
export const logout = async (_, res) => {
    try {
        return res
            .cookie("token", "", {
                ...cookieOptions,
                maxAge: 0,
            })
            .json({
                message: "Logged out successfully.",
                success: true,
            });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// GET PROFILE
export const getprofile = async (req, res) => {
    try {
        const userId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                message: "Invalid user id",
                success: false,
            });
        }

        const user = await User.findById(userId)
            .select("-password -resetPasswordToken -resetPasswordExpires -otp -otpExpiry -otpAttempts")
            .populate({
                path: "posts",
                options: { sort: { createdAt: -1 } },
            })
            .populate({ path: "bookmarks" });

        if (!user) {
            return res.status(404).json({
                message: "User not found.",
                success: false,
            });
        }

        const viewerId = String(req.id);
        const isSelf = viewerId === String(userId);

        const viewer = await User.findById(viewerId)
            .select("blockedUsers");

        if (!viewer) {
            return res.status(404).json({
                message: "User not found.",
                success: false,
            });
        }

        const blockedByMe = viewer.blockedUsers.some(
            (id) => id.toString() === String(userId)
        );

        const blockedMe = user.blockedUsers.some(
            (id) => id.toString() === viewerId
        );

        if (blockedMe) {
            return res.status(403).json({
                message: "This profile is not available.",
                success: false,
            });
        }

        const isFollower = user.followers.some(
            (id) => id.toString() === viewerId
        );

        const data = user.toObject();

        data.isBlockedByMe = blockedByMe;
        data.isLocked = false;

        if (!isSelf) {
            delete data.blockedUsers;
            data.bookmarks = [];
        }

        if (user.isPrivate && !isSelf && !isFollower) {
            data.isLocked = true;
            data.posts = [];
        }

        return res.status(200).json({
            user: data,
            success: true,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// EDIT PROFILE
export const editprofile = async (req, res) => {
    try {
        const userId = req.id;
        const { username, bio, gender } = req.body;
        const profilePicture = req.file;

        const user = await User.findById(userId).select(
            "-password -resetPasswordToken -resetPasswordExpires -otp -otpExpiry -otpAttempts"
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found.",
                success: false,
            });
        }

        if (username) {
            const taken = await User.findOne({
                username,
                _id: { $ne: userId },
            });

            if (taken) {
                return res.status(409).json({
                    message: "Username already taken.",
                    success: false,
                });
            }

            user.username = username.trim();
        }

        if (bio !== undefined) user.bio = bio;
        if (gender) user.gender = gender;

        if (profilePicture) {
            const fileUri = `data:${profilePicture.mimetype};base64,${profilePicture.buffer.toString("base64")}`;

            const cloudResponse =
                await cloudinary.uploader.upload(fileUri);

            user.profilePicture = cloudResponse.secure_url;
        }

        await user.save();

        return res.status(200).json({
            message: "Profile updated.",
            success: true,
            user,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// SUGGEST USERS
export const getSuggestUsers = async (req, res) => {
    try {
        const me = await User.findById(req.id)
            .select("blockedUsers");

        const suggestedUsers = await User.find({
            _id: {
                $ne: req.id,
                $nin: me.blockedUsers,
            },
            blockedUsers: { $ne: req.id },
        })
            .select("-password -resetPasswordToken -resetPasswordExpires -blockedUsers -otp -otpExpiry -otpAttempts")
            .limit(10);

        return res.status(200).json({
            success: true,
            users: suggestedUsers,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// SEARCH USERS
export const searchUsers = async (req, res) => {
    try {
        const q = String(req.query.q || "").trim();

        if (!q) {
            return res.status(200).json({
                success: true,
                users: [],
            });
        }

        const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const me = await User.findById(req.id)
            .select("blockedUsers");

        const users = await User.find({
            username: {
                $regex: safe,
                $options: "i",
            },
            _id: {
                $ne: req.id,
                $nin: me.blockedUsers,
            },
            blockedUsers: { $ne: req.id },
        })
            .select("username profilePicture")
            .limit(10);

        return res.status(200).json({
            success: true,
            users,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// FOLLOW / UNFOLLOW + LIVE NOTIFICATION
export const followOrUnfollow = async (req, res) => {
    try {
        const followKarneWala = String(req.id);
        const jiskoFollowKrunga = String(req.params.id);

        if (!mongoose.Types.ObjectId.isValid(jiskoFollowKrunga)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user id",
            });
        }

        if (followKarneWala === jiskoFollowKrunga) {
            return res.status(400).json({
                success: false,
                message: "You cannot follow or unfollow yourself",
            });
        }

        const [user, targetUser] = await Promise.all([
            User.findById(followKarneWala),
            User.findById(jiskoFollowKrunga),
        ]);

        if (!user || !targetUser) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        // BLOCK CHECK
        const eitherBlocked =
            user.blockedUsers.some(
                (id) => id.toString() === jiskoFollowKrunga
            ) ||
            targetUser.blockedUsers.some(
                (id) => id.toString() === followKarneWala
            );

        if (eitherBlocked) {
            return res.status(403).json({
                success: false,
                message: "You can't follow this user.",
            });
        }

        // CHECK FOLLOWING
        const isFollowing = user.following.some(
            (id) => id.toString() === jiskoFollowKrunga
        );

        // UNFOLLOW
        if (isFollowing) {
            await Promise.all([
                User.updateOne(
                    { _id: followKarneWala },
                    {
                        $pull: {
                            following: jiskoFollowKrunga,
                        },
                    }
                ),

                User.updateOne(
                    { _id: jiskoFollowKrunga },
                    {
                        $pull: {
                            followers: followKarneWala,
                        },
                    }
                ),
            ]);

            return res.status(200).json({
                success: true,
                following: false,
                message: "Unfollowed successfully",
            });
        }

        // PRIVATE ACCOUNT
        if (targetUser.isPrivate) {
            return res.status(403).json({
                success: false,
                message: "This account is private. Follow request feature is required.",
            });
        }

        // FOLLOW SAVE
        await Promise.all([
            User.updateOne(
                { _id: followKarneWala },
                {
                    $addToSet: {
                        following: jiskoFollowKrunga,
                    },
                }
            ),

            User.updateOne(
                { _id: jiskoFollowKrunga },
                {
                    $addToSet: {
                        followers: followKarneWala,
                    },
                }
            ),
        ]);

        // NOTIFICATION SAVE + SOCKET EMIT
        if (targetUser.notificationsEnabled !== false) {
            try {
                await createNotification({
                    req,
                    receiverId: jiskoFollowKrunga,
                    type: "follow",
                    message: `${user.username} started following you`,
                });
            } catch (notificationError) {
                console.error(
                    "Follow notification error:",
                    notificationError
                );
            }
        }

        return res.status(200).json({
            success: true,
            following: true,
            message: "Followed successfully",
        });

    } catch (error) {
        console.log("Follow Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// BLOCK / UNBLOCK
export const blockOrUnblock = async (req, res) => {
    try {
        const me = String(req.id);
        const target = String(req.params.id);

        if (!mongoose.Types.ObjectId.isValid(target)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user id",
            });
        }

        if (me === target) {
            return res.status(400).json({
                success: false,
                message: "You cannot block yourself",
            });
        }

        const [user, targetUser] = await Promise.all([
            User.findById(me),
            User.findById(target),
        ]);

        if (!user || !targetUser) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const isBlocked = user.blockedUsers.some(
            (id) => id.toString() === target
        );

        if (isBlocked) {
            await User.updateOne(
                { _id: me },
                { $pull: { blockedUsers: target } }
            );

            return res.status(200).json({
                success: true,
                blocked: false,
                message: "User unblocked",
            });
        }

        await Promise.all([
            User.updateOne(
                { _id: me },
                {
                    $addToSet: { blockedUsers: target },
                    $pull: {
                        following: target,
                        followers: target,
                    },
                }
            ),

            User.updateOne(
                { _id: target },
                {
                    $pull: {
                        following: me,
                        followers: me,
                    },
                }
            ),
        ]);

        return res.status(200).json({
            success: true,
            blocked: true,
            message: "User blocked",
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// GET BLOCKED USERS
export const getBlockedUsers = async (req, res) => {
    try {
        const user = await User.findById(req.id)
            .populate("blockedUsers", "username profilePicture");

        return res.status(200).json({
            success: true,
            users: user?.blockedUsers || [],
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

// FORGOT PASSWORD
export const forgotPassword = async (req, res) => {
    const genericResponse = {
        message: "If this email exists, a reset link has been sent.",
        success: true,
    };

    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required.",
                success: false,
            });
        }

        const user = await User.findOne({
            email: normalizeEmail(email),
        });

        if (!user) {
            return res.status(200).json(genericResponse);
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        user.resetPasswordToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordExpires =
            Date.now() + 10 * 60 * 1000;

        await user.save();

        const resetLink =
            `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

        try {
            await sendEmail({
                to: user.email,
                subject: "Reset your password",
                html: `
                    <p>Hi ${user.username},</p>
                    <p>Password reset karne ke liye neeche link pe click karo. Ye link 10 minute tak valid hai.</p>
                    <a href="${resetLink}">${resetLink}</a>
                    <p>Agar tumne request nahi ki, to is email ko ignore karo.</p>
                `,
            });

        } catch (mailError) {
            user.resetPasswordToken = undefined;
            user.resetPasswordExpires = undefined;

            await user.save();

            console.log(mailError);

            return res.status(500).json({
                message: "Could not send reset email. Try again later.",
                success: false,
            });
        }

        return res.status(200).json(genericResponse);

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// RESET PASSWORD
export const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password || password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters.",
                success: false,
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({
                message: "Token is invalid or has expired.",
                success: false,
            });
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;

        await user.save();

        return res.status(200).json({
            message: "Password reset successfully. Please login.",
            success: true,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// CHANGE PASSWORD
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Both passwords are required.",
                success: false,
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                message: "New password must be at least 6 characters.",
                success: false,
            });
        }

        const user = await User.findById(req.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found.",
                success: false,
            });
        }

        const match = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!match) {
            return res.status(401).json({
                message: "Current password is incorrect.",
                success: false,
            });
        }

        user.password = await bcrypt.hash(newPassword, 10);

        await user.save();

        return res.status(200).json({
            message: "Password changed successfully.",
            success: true,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// UPDATE SETTINGS
export const updateSettings = async (req, res) => {
    try {
        const { isPrivate, notificationsEnabled } = req.body;

        const update = {};

        if (typeof isPrivate === "boolean") {
            update.isPrivate = isPrivate;
        }

        if (typeof notificationsEnabled === "boolean") {
            update.notificationsEnabled = notificationsEnabled;
        }

        const user = await User.findByIdAndUpdate(
            req.id,
            update,
            { new: true }
        ).select("isPrivate notificationsEnabled");

        return res.status(200).json({
            message: "Settings updated.",
            success: true,
            settings: user,
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};

// DELETE ACCOUNT
export const deleteAccount = async (req, res) => {
    try {
        const userId = req.id;
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({
                message: "Password is required.",
                success: false,
            });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found.",
                success: false,
            });
        }

        const match = await bcrypt.compare(
            password,
            user.password
        );

        if (!match) {
            return res.status(401).json({
                message: "Incorrect password.",
                success: false,
            });
        }

        const myPosts = await Post.find({
            author: userId,
        }).select("_id");

        const postIds = myPosts.map((p) => p._id);

        await Comment.deleteMany({
            $or: [
                { author: userId },
                { post: { $in: postIds } },
            ],
        });

        await Post.deleteMany({ author: userId });

        await User.updateMany(
            { followers: userId },
            { $pull: { followers: userId } }
        );

        await User.updateMany(
            { following: userId },
            { $pull: { following: userId } }
        );

        await User.findByIdAndDelete(userId);

        return res
            .cookie("token", "", {
                ...cookieOptions,
                maxAge: 0,
            })
            .status(200)
            .json({
                message: "Account deleted.",
                success: true,
            });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: "Server error",
            success: false,
        });
    }
};