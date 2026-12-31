
import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import connectDB from "./config/database.js";

// Import Routers
import userRouter from "./routers/user.router.js";
import postRouter from "./routers/post.router.js";

import messageRouter from "./routers/message.router.js";
import notificationRouter from "./routers/notification.router.js";
import storyRouters from "./routers/story.router.js";
// Socket
import { initializeSocket } from "./socket/socket.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 3000;

// CORS
app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
    })
);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// IMPORTANT: Cookie Parser
app.use(cookieParser());

// Socket.IO
const io = initializeSocket(server);
app.set("io", io);

// API Routes
app.use("/api/v1/user", userRouter);
app.use("/api/v1/post", postRouter);
app.use("/api/v1/story", storyRouters);
app.use("/api/v1/message", messageRouter);
app.use("/api/v1/notification", notificationRouter);

// Health Check
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Backend server is running successfully",
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`,
    });
});

// Start Server
const startServer = async () => {
    try {
        await connectDB();

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
            console.log("MongoDB connected");
            console.log("Socket.IO running");
        });
    } catch (error) {
        console.error("Backend startup failed:", error);
        process.exit(1);
    }
};

startServer();
