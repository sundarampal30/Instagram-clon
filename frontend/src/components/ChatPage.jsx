import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";

import { useSocket } from "@/context-post/SocketContext";

import {
    Search,
    Send,
    MessageCircle,
} from "lucide-react";

const API =
    `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/v1`;

export default function ChatPage() {
    const { socket, onlineUsers, messageStatus } = useSocket();

    const { user: currentUser } = useSelector(
        (store) => store.auth
    );

    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");

    const [typing, setTyping] = useState(false);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(false);

    const currentUserId = currentUser?._id?.toString();
    const selectedUserId = selectedUser?._id?.toString();

    const getAuthConfig = () => {
        const token = localStorage.getItem("token");
        return {
            withCredentials: true,
            ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
        };
    };

    // LOAD USERS
    useEffect(() => {
        let active = true;

        const loadUsers = async () => {
            try {
                setLoading(true);

                const res = await axios.get(
                    `${API}/user/suggested`,
                    getAuthConfig()
                );

                if (active) {
                    setUsers(res.data.users || []);
                }
            } catch (error) {
                console.error(
                    "Users loading error:",
                    error
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        loadUsers();

        return () => {
            active = false;
        };
    }, []);

    // LOAD CHAT HISTORY
    useEffect(() => {
        let active = true;

        setMessages([]);
        setTyping(false);

        if (!selectedUserId) return;

        const loadMessages = async () => {
            try {
                const res = await axios.get(
                    `${API}/message/all/${selectedUserId}`,
                    getAuthConfig()
                );

                if (!active) return;

                const loadedMessages =
                    res.data.messages || [];

                setMessages(loadedMessages);

                loadedMessages.forEach((msg) => {
                    if (
                        msg.receiverId?.toString() === currentUserId &&
                        msg.status === "sent"
                    ) {
                        socket?.emit("messageReceived", {
                            messageId: msg._id,
                        });
                    }
                });

                socket?.emit("markMessagesSeen", {
                    senderId: selectedUserId,
                });
            } catch (error) {
                console.error(
                    "Messages loading error:",
                    error
                );
            }
        };

        loadMessages();

        return () => {
            active = false;
        };
    }, [selectedUserId, currentUserId, socket]);

    // SOCKET EVENTS
    useEffect(() => {
        if (!socket || !selectedUserId) return;

        const handleMessage = (newMessage) => {
            const senderId =
                newMessage.senderId?.toString();

            const receiverId =
                newMessage.receiverId?.toString();

            const isCurrentChat =
                (senderId === selectedUserId &&
                    receiverId === currentUserId) ||
                (senderId === currentUserId &&
                    receiverId === selectedUserId);

            if (!isCurrentChat) return;

            setMessages((prev) => {
                const exists = prev.some(
                    (msg) => msg._id === newMessage._id
                );

                if (exists) return prev;

                return [...prev, newMessage];
            });

            if (senderId === selectedUserId) {
                socket.emit("messageReceived", {
                    messageId: newMessage._id,
                });

                socket.emit("markMessagesSeen", {
                    senderId: selectedUserId,
                });
            }
        };

        const handleTyping = ({ senderId }) => {
            if (senderId?.toString() === selectedUserId) {
                setTyping(true);
            }
        };

        const handleStopTyping = ({ senderId }) => {
            if (senderId?.toString() === selectedUserId) {
                setTyping(false);
            }
        };

        socket.on("newMessage", handleMessage);
        socket.on("userTyping", handleTyping);
        socket.on("userStopTyping", handleStopTyping);

        return () => {
            socket.off("newMessage", handleMessage);
            socket.off("userTyping", handleTyping);
            socket.off("userStopTyping", handleStopTyping);
        };
    }, [socket, selectedUserId, currentUserId]);

    // SEND MESSAGE
    const sendMessage = async (e) => {
        e.preventDefault();

        const text = message.trim();

        if (!text || !selectedUserId) return;

        try {
            setMessage("");

            socket?.emit("stopTyping", {
                receiverId: selectedUserId,
            });

            const res = await axios.post(
                `${API}/message/send`,
                {
                    receiverId: selectedUserId,
                    message: text,
                },
                getAuthConfig()
            );

            const newMessage = res.data.message;

            if (newMessage) {
                setMessages((prev) => {
                    const exists = prev.some(
                        (msg) => msg._id === newMessage._id
                    );

                    if (exists) return prev;

                    return [...prev, newMessage];
                });
            }
        } catch (error) {
            setMessage(text);

            console.error(
                "Message sending error:",
                error
            );
        }
    };

    // TYPING
    const handleInput = (e) => {
        const value = e.target.value;

        setMessage(value);

        if (!selectedUserId) return;

        socket?.emit(
            value.trim() ? "typing" : "stopTyping",
            {
                receiverId: selectedUserId,
            }
        );
    };

    // FILTER USERS
    const filteredUsers = users.filter((item) =>
        item.username
            ?.toLowerCase()
            .includes(search.toLowerCase())
    );

    // ONLINE STATUS
    const isOnline = (id) =>
        onlineUsers.includes(id?.toString());

    // MESSAGE STATUS
    const getStatus = (msg) =>
        messageStatus[msg._id] || msg.status || "sent";

    return (
        <div className="h-[calc(100vh-90px)] p-3 md:p-5">

            <div className="max-w-7xl mx-auto h-full bg-white border rounded-2xl shadow-sm flex overflow-hidden">

                {/* SIDEBAR */}
                <div className="w-28 sm:w-72 md:w-80 border-r flex flex-col">

                    <div className="p-3 md:p-4 border-b">

                        <h2 className="text-xl md:text-2xl font-bold mb-4">
                            Messages
                        </h2>

                        <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-3">

                            <Search size={18} />

                            <input
                                value={search}
                                onChange={(e) =>
                                    setSearch(e.target.value)
                                }
                                placeholder="Search..."
                                className="bg-transparent outline-none p-3 w-full min-w-0 text-sm"
                            />

                        </div>
                    </div>

                    <div className="overflow-y-auto flex-1">

                        {loading && (
                            <p className="p-4 text-gray-500 text-sm">
                                Loading users...
                            </p>
                        )}

                        {!loading && filteredUsers.length === 0 && (
                            <p className="p-4 text-gray-500 text-sm">
                                No users found.
                            </p>
                        )}

                        {filteredUsers.map((item) => (
                            <button
                                key={item._id}
                                type="button"
                                onClick={() =>
                                    setSelectedUser(item)
                                }
                                className={`w-full flex items-center gap-3 p-3 md:p-4 text-left hover:bg-gray-100 ${selectedUserId === item._id?.toString()
                                    ? "bg-blue-50"
                                    : ""
                                    }`}
                            >

                                <div className="relative shrink-0">

                                    <img
                                        src={
                                            item.profilePicture ||
                                            "https://via.placeholder.com/45"
                                        }
                                        alt={item.username}
                                        className="w-11 h-11 rounded-full object-cover"
                                    />

                                    {isOnline(item._id) && (
                                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                                    )}

                                </div>

                                <div className="hidden sm:block min-w-0">

                                    <p className="font-semibold truncate">
                                        {item.username}
                                    </p>

                                    <p className="text-xs text-gray-500">
                                        {isOnline(item._id)
                                            ? "Active now"
                                            : "Offline"}
                                    </p>

                                </div>

                            </button>
                        ))}

                    </div>
                </div>

                {/* CHAT AREA */}
                <div className="flex-1 flex flex-col min-w-0">

                    {!selectedUser ? (

                        <div className="flex-1 flex flex-col items-center justify-center text-gray-400">

                            <MessageCircle size={65} />

                            <h2 className="text-xl font-semibold mt-4">
                                Your Messages
                            </h2>

                            <p className="text-sm">
                                Select a user to start chatting.
                            </p>

                        </div>

                    ) : (

                        <>
                            {/* HEADER */}
                            <div className="p-3 md:p-4 border-b flex items-center gap-3">

                                <img
                                    src={
                                        selectedUser.profilePicture ||
                                        "https://via.placeholder.com/45"
                                    }
                                    alt={selectedUser.username}
                                    className="w-11 h-11 rounded-full object-cover"
                                />

                                <div>

                                    <h2 className="font-bold">
                                        {selectedUser.username}
                                    </h2>

                                    <p className="text-xs text-gray-500">
                                        {isOnline(selectedUserId)
                                            ? "Active now"
                                            : "Offline"}
                                    </p>

                                </div>

                            </div>

                            {/* MESSAGES */}
                            <div className="flex-1 overflow-y-auto p-3 md:p-5 space-y-3">

                                {messages.map((msg) => {

                                    const isSender =
                                        msg.senderId?.toString() === currentUserId;

                                    const status = getStatus(msg);

                                    return (
                                        <div
                                            key={msg._id}
                                            className={`flex ${isSender
                                                ? "justify-end"
                                                : "justify-start"
                                                }`}
                                        >

                                            <div
                                                className={`max-w-[85%] sm:max-w-xs md:max-w-md p-3 rounded-2xl shadow-sm ${isSender
                                                    ? "bg-blue-600 text-white rounded-br-sm"
                                                    : "bg-gray-100 text-gray-900 rounded-bl-sm"
                                                    }`}
                                            >

                                                <p className="break-words">
                                                    {msg.message}
                                                </p>

                                                {isSender && (
                                                    <div className="flex justify-end mt-1">

                                                        <span
                                                            className={`text-xs ${status === "seen"
                                                                ? "text-sky-200"
                                                                : "text-blue-100"
                                                                }`}
                                                        >
                                                            {status === "sent"
                                                                ? "✓"
                                                                : "✓✓"}
                                                        </span>

                                                        {status === "seen" && (
                                                            <span className="sr-only">
                                                                Seen
                                                            </span>
                                                        )}

                                                    </div>
                                                )}

                                            </div>

                                        </div>
                                    );
                                })}

                                {typing && (
                                    <p className="text-sm text-green-600">
                                        {selectedUser.username} is typing...
                                    </p>
                                )}

                                <div />

                            </div>

                            {/* INPUT */}
                            <form
                                onSubmit={sendMessage}
                                className="p-3 md:p-4 border-t flex gap-2"
                            >

                                <input
                                    value={message}
                                    onChange={handleInput}
                                    onBlur={() => {
                                        socket?.emit("stopTyping", {
                                            receiverId: selectedUserId,
                                        });
                                    }}
                                    placeholder="Write a message..."
                                    className="flex-1 min-w-0 border rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-400"
                                />

                                <button
                                    type="submit"
                                    disabled={!message.trim()}
                                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 md:px-5 rounded-xl"
                                >
                                    <Send size={20} />
                                </button>

                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}