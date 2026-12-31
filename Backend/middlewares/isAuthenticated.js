
import jwt from "jsonwebtoken";

const isAuthenticated = (req, res, next) => {
    try {
        // Get JWT token from cookie
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please login.",
            });
        }

        // Check secret key
        if (!process.env.SECRET_KEY) {
            console.error("SECRET_KEY is missing in environment variables");

            return res.status(500).json({
                success: false,
                message: "Server configuration error",
            });
        }

        // Verify token
        const decoded = jwt.verify(
            token,
            process.env.SECRET_KEY
        );

        if (!decoded?.userId) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token",
            });
        }

        // Attach authenticated user ID
        req.id = decoded.userId;

        next();

    } catch (error) {
        console.error("Authentication Error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token. Please login again.",
        });
    }
};

export default isAuthenticated;
