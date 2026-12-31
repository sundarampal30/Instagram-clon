
import { Message } from "../models/message.model.js";
import { emitToUser } from "../socket/socket.js";

// SEND MESSAGE
export const sendMessage = async (req, res) => {
    try {
        const senderId = req.id;
        const { receiverId, message } = req.body;

        if (!receiverId || !message?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Receiver and message required",
            });
        }

        if (senderId.toString() === receiverId.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot message yourself",
            });
        }

        const newMessage = await Message.create({
            senderId,
            receiverId,
            message: message.trim(),
            status: "sent",
        });

        const io = req.app.get("io");

        // Receiver ke devices par
        emitToUser(
            io,
            receiverId,
            "newMessage",
            newMessage
        );

        // Sender ke other devices par
        emitToUser(
            io,
            senderId,
            "newMessage",
            newMessage
        );

        return res.status(201).json({
            success: true,
            message: newMessage,
        });

    } catch (error) {
        console.error("Send message:", error);

        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// GET CHAT
export const getMessages = async (req, res) => {
    try {
        const userId = req.id;
        const { receiverId } = req.params;

        const messages = await Message.find({
            $or: [
                {
                    senderId: userId,
                    receiverId,
                },
                {
                    senderId: receiverId,
                    receiverId: userId,
                },
            ],
        }).sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            messages,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// MARK DELIVERED
export const markDelivered = async (req, res) => {
    try {
        const { messageId } = req.params;

        const message = await Message.findOneAndUpdate(
            {
                _id: messageId,
                receiverId: req.id,
                status: "sent",
            },
            {
                $set: {
                    status: "delivered",
                    deliveredAt: new Date(),
                },
            },
            { new: true }
        );

        if (!message) {
            return res.status(404).json({
                success: false,
                message: "Message not found or already delivered",
            });
        }

        emitToUser(
            req.app.get("io"),
            message.senderId,
            "messageDelivered",
            {
                messageId: message._id.toString(),
            }
        );

        return res.status(200).json({
            success: true,
            message,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// MARK SEEN
export const markSeen = async (req, res) => {
    try {
        const { senderId } = req.body;

        if (!senderId) {
            return res.status(400).json({
                success: false,
                message: "Sender ID required",
            });
        }

        const messages = await Message.find({
            senderId,
            receiverId: req.id,
            status: { $ne: "seen" },
        }).select("_id");

        const ids = messages.map((item) => item._id);

        if (ids.length > 0) {
            await Message.updateMany(
                {
                    _id: { $in: ids },
                    receiverId: req.id,
                },
                {
                    $set: {
                        status: "seen",
                        seenAt: new Date(),
                    },
                }
            );

            emitToUser(
                req.app.get("io"),
                senderId,
                "messagesSeen",
                {
                    messageIds: ids.map((id) => id.toString()),
                }
            );
        }

        return res.status(200).json({
            success: true,
            messageIds: ids,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
