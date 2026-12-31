
import express from "express";

import isAuthenticated from "../middlewares/isAuthenticated.js";

import {
    sendMessage,
    getMessages,
    markDelivered,
    markSeen,
} from "../controller/message.controller.js";

const router = express.Router();

router.post("/send", isAuthenticated, sendMessage);

router.get(
    "/all/:receiverId",
    isAuthenticated,
    getMessages
);

router.put(
    "/delivered/:messageId",
    isAuthenticated,
    markDelivered
);

router.put(
    "/seen",
    isAuthenticated,
    markSeen
);

export default router;
