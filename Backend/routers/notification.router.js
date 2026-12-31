
import express from "express";
import isAuthenticated from "../middlewares/isAuthenticated.js";

import {
    getNotifications,
    markNotificationRead,
} from "../controller/notification.controller.js";

const router = express.Router();

router.get("/", isAuthenticated, getNotifications);

router.put(
    "/read/:id",
    isAuthenticated,
    markNotificationRead
);

export default router;
