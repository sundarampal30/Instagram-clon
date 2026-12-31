
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import cookie from "cookie";

import { Message } from "../models/message.model.js";

const onlineUsers = new Map();

// GET RECEIVER SOCKET ID
export const getReceiverSocketId = (userId) => {
    return onlineUsers.get(userId.toString());
};

// EMIT EVENT TO USER
export const emitToUser = (io, userId, event, data) => {
    if (!io || !userId) return;

    const sockets = onlineUsers.get(userId.toString());

    sockets?.forEach((socketId) => {
        io.to(socketId).emit(event, data);
    });
};

// INITIALIZE SOCKET
export const initializeSocket = (server) => {

    const io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL || "http://localhost:5173",
            methods: ["GET", "POST"],
            credentials: true,
        },
    });

    // SOCKET AUTHENTICATION
    io.use((socket, next) => {
        try {
            const cookies = cookie.parse(
                socket.handshake.headers.cookie || ""
            );

            const token =
                socket.handshake.auth?.token ||
                cookies.token;

            if (!token) {
                return next(new Error("Unauthorized: Token missing"));
            }

            const decoded = jwt.verify(
                token,
                process.env.SECRET_KEY
            );

            const userId =
                decoded.userId ||
                decoded.id ||
                decoded._id;

            if (!userId) {
                return next(new Error("Invalid user"));
            }

            socket.data.userId = userId.toString();

            next();

        } catch (error) {
            console.error("Socket JWT Error:", error.message);
            next(new Error("Invalid or expired token"));
        }
    });

    // SOCKET CONNECTION
    io.on("connection", (socket) => {

        const userId = socket.data.userId;

        console.log("User connected:", userId);

        // ONLINE USERS
        if (!onlineUsers.has(userId)) {
            onlineUsers.set(userId, new Set());
        }

        onlineUsers.get(userId).add(socket.id);

        io.emit("getOnlineUsers", [...onlineUsers.keys()]);

        // TYPING
        socket.on("typing", ({ receiverId } = {}) => {
            if (!receiverId) return;

            emitToUser(io, receiverId, "userTyping", {
                senderId: userId,
            });
        });

        // STOP TYPING
        socket.on("stopTyping", ({ receiverId } = {}) => {
            if (!receiverId) return;

            emitToUser(io, receiverId, "userStopTyping", {
                senderId: userId,
            });
        });

        // MESSAGE DELIVERED
        socket.on("messageReceived", async ({ messageId } = {}) => {
            try {
                if (!messageId) return;

                const message = await Message.findOneAndUpdate(
                    {
                        _id: messageId,
                        receiverId: userId,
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

                if (!message) return;

                emitToUser(
                    io,
                    message.senderId,
                    "messageDelivered",
                    {
                        messageId: message._id.toString(),
                    }
                );

            } catch (error) {
                console.error("Delivery error:", error.message);
            }
        });

        // MESSAGE SEEN
        socket.on("markMessagesSeen", async ({ senderId } = {}) => {
            try {
                if (!senderId) return;

                const messages = await Message.find({
                    senderId,
                    receiverId: userId,
                    status: { $ne: "seen" },
                }).select("_id");

                if (!messages.length) return;

                const messageIds = messages.map(
                    (message) => message._id
                );

                await Message.updateMany(
                    {
                        _id: { $in: messageIds },
                        receiverId: userId,
                    },
                    {
                        $set: {
                            status: "seen",
                            seenAt: new Date(),
                        },
                    }
                );

                emitToUser(
                    io,
                    senderId,
                    "messagesSeen",
                    {
                        messageIds: messageIds.map(
                            (id) => id.toString()
                        ),
                    }
                );

            } catch (error) {
                console.error("Seen error:", error.message);
            }
        });

        // DISCONNECT
        socket.on("disconnect", () => {

            const sockets = onlineUsers.get(userId);

            sockets?.delete(socket.id);

            if (sockets?.size === 0) {
                onlineUsers.delete(userId);
            }

            io.emit("getOnlineUsers", [...onlineUsers.keys()]);

            console.log("User disconnected:", userId);
        });
    });

    return io;
};
