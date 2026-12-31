
import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

import { io } from "socket.io-client";
import { useSelector } from "react-redux";

const SocketContext = createContext(null);

const SOCKET_URL =
    import.meta.env.VITE_API_URL || "http://localhost:3000";

export const SocketProvider = ({ children }) => {
    const { user } = useSelector((store) => store.auth);

    const [socket, setSocket] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState([]);

    const [notifications, setNotifications] = useState([]);
    const [messages, setMessages] = useState([]);
    const [typingUsers, setTypingUsers] = useState([]);
    const [messageStatus, setMessageStatus] = useState({});

    const [feedEvents, setFeedEvents] = useState([]);
    const [storyEvents, setStoryEvents] = useState([]);
    const [reelEvents, setReelEvents] = useState([]);

    useEffect(() => {
        if (!user?._id) {
            setSocket(null);
            setOnlineUsers([]);
            return;
        }

        // COOKIE BASED SOCKET AUTHENTICATION
        const connection = io(SOCKET_URL, {
            withCredentials: true,
            transports: ["websocket", "polling"],
        });

        setSocket(connection);

        // CONNECTION
        connection.on("connect", () => {
            console.log("Socket connected:", connection.id);
        });

        connection.on("disconnect", (reason) => {
            console.log("Socket disconnected:", reason);
        });

        connection.on("connect_error", (error) => {
            console.error("Socket authentication error:", error.message);
        });

        // ONLINE USERS
        connection.on("getOnlineUsers", (users) => {
            setOnlineUsers(
                (users || []).map((id) => id.toString())
            );
        });

        // NOTIFICATIONS
        connection.on("newNotification", (notification) => {
            setNotifications((prev) => [
                notification,
                ...prev,
            ]);
        });

        // REALTIME MESSAGES
        connection.on("newMessage", (newMessage) => {
            setMessages((prev) => {
                const exists = prev.some(
                    (item) => item._id === newMessage._id
                );

                if (exists) return prev;

                return [...prev, newMessage];
            });
        });

        // TYPING
        connection.on("userTyping", ({ senderId }) => {
            setTypingUsers((prev) => {
                if (prev.includes(senderId)) return prev;

                return [...prev, senderId];
            });
        });

        connection.on("userStopTyping", ({ senderId }) => {
            setTypingUsers((prev) =>
                prev.filter((id) => id !== senderId)
            );
        });

        // MESSAGE DELIVERED
        connection.on("messageDelivered", ({ messageId }) => {
            setMessageStatus((prev) => ({
                ...prev,
                [messageId]: "delivered",
            }));
        });

        // MESSAGE SEEN
        connection.on("messagesSeen", ({ messageIds }) => {
            setMessageStatus((prev) => {
                const updated = { ...prev };

                (messageIds || []).forEach((id) => {
                    updated[id] = "seen";
                });

                return updated;
            });
        });

        // FEED EVENTS
        const postEvents = [
            "newPost",
            "postLiked",
            "postUnliked",
            "newComment",
            "postDeleted",
        ];

        // STORY EVENTS
        const storyEvents = [
            "storyCreated",
            "storyUpdated",
            "storyDeleted",
            "storyViewed",
        ];

        // REEL EVENTS
        const reelEvents = [
            "newReel",
            "reelLiked",
            "reelUnliked",
            "reelCommented",
        ];

        // HANDLE FEED EVENTS
        const handleFeedEvent = (eventName, data) => {
            setFeedEvents((prev) => [
                {
                    type: eventName,
                    data,
                    id: Date.now() + Math.random(),
                },
                ...prev,
            ]);
        };

        // HANDLE STORY EVENTS
        const handleStoryEvent = (eventName, data) => {
            setStoryEvents((prev) => [
                {
                    type: eventName,
                    data,
                    id: Date.now() + Math.random(),
                },
                ...prev,
            ]);
        };

        // HANDLE REEL EVENTS
        const handleReelEvent = (eventName, data) => {
            setReelEvents((prev) => [
                {
                    type: eventName,
                    data,
                    id: Date.now() + Math.random(),
                },
                ...prev,
            ]);
        };

        postEvents.forEach((event) => {
            connection.on(event, (data) => {
                handleFeedEvent(event, data);
            });
        });

        storyEvents.forEach((event) => {
            connection.on(event, (data) => {
                handleStoryEvent(event, data);
            });
        });

        reelEvents.forEach((event) => {
            connection.on(event, (data) => {
                handleReelEvent(event, data);
            });
        });

        // CLEANUP
        return () => {
            connection.removeAllListeners();
            connection.disconnect();

            setSocket((current) =>
                current === connection ? null : current
            );

            setOnlineUsers([]);
            setTypingUsers([]);
        };

    }, [user?._id]);

    return (
        <SocketContext.Provider
            value={{
                socket,
                onlineUsers,

                notifications,
                setNotifications,

                messages,
                setMessages,

                typingUsers,
                messageStatus,

                feedEvents,
                storyEvents,
                reelEvents,
            }}
        >
            {children}
        </SocketContext.Provider>
    );
};

// CUSTOM HOOK
export const useSocket = () => {
    const context = useContext(SocketContext);

    if (!context) {
        throw new Error(
            "useSocket must be used inside SocketProvider"
        );
    }

    return context;
};
