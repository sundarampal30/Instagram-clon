
import { Notification } from "../models/notification.model.js";
import { emitToUser } from "../socket/socket.js";

// GET NOTIFICATIONS
export const getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            receiver: req.id,
        })
            .populate("sender", "username profilePicture")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            notifications,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// MARK AS READ
export const markNotificationRead = async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                receiver: req.id,
            },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found",
            });
        }

        return res.json({
            success: true,
            notification,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// CREATE NOTIFICATION
export const createNotification = async ({
    req,
    receiverId,
    type,
    message,
    postId = null,
}) => {
    const notification = await Notification.create({
        sender: req.id,
        receiver: receiverId,
        type,
        message,
        postId,
    });

    const populated = await notification.populate(
        "sender",
        "username profilePicture"
    );

    emitToUser(
        req.app.get("io"),
        receiverId.toString(),
        "newNotification",
        populated
    );

    return populated;
};
