import { useSocket } from "@/context-post/SocketContext";
import Chat from "@/components/Chat";
const Chat = () => {
    const { onlineUsers } = useSocket();

    console.log("Online users:", onlineUsers);

    return (
        <div>
            Online users: {onlineUsers.length}
        </div>
    );
};

export default Chat;