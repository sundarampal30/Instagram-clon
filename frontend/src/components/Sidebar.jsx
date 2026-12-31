
import React, { useState } from "react";

import {
    Home,
    Search,
    Compass,
    MessageCircle,
    Heart,
    PlusSquare,
    LogOut,
} from "lucide-react";

import {
    Avatar,
    AvatarImage,
    AvatarFallback,
} from "@/components/ui/avatar";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { toast } from "sonner";
import axios from "axios";

import {
    useNavigate,
    useLocation,
} from "react-router-dom";

import {
    useDispatch,
    useSelector,
} from "react-redux";

import { setAuthUser } from "@/redux/authSlice";

import CreatePost from "@/components/CreatePost";
import SearchDialog from "@/components/SearchDialog";

const EMPTY_LIST = [];

function Sidebar() {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();

    const { user } = useSelector((store) => store.auth);

    const notifications = useSelector(
        (store) =>
            store.realTimeNotification?.likeNotification ?? EMPTY_LIST
    );

    const [createOpen, setCreateOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);

    // SIDEBAR ITEMS
    const sidebarItems = [
        {
            name: "Home",
            icon: Home,
            action: () => navigate("/"),
            active: location.pathname === "/",
        },
        {
            name: "Search",
            icon: Search,
            action: () => setSearchOpen(true),
        },
        {
            name: "Explore",
            icon: Compass,
            action: () => navigate("/explore"),
            active: location.pathname === "/explore",
        },
        {
            name: "Messages",
            icon: MessageCircle,
            action: () => navigate("/chat"),
            active: location.pathname.startsWith("/chat"),
        },
        {
            name: "Notifications",
            icon: Heart,
            action: () => setNotifOpen(true),
        },
        {
            name: "Create",
            icon: PlusSquare,
            action: () => setCreateOpen(true),
        },
        {
            name: "Profile",
            icon: null,
            action: () => {
                if (user?._id) {
                    navigate(`/profile/${user._id}`);
                }
            },
            active: location.pathname.startsWith("/profile"),
        },
    ];

    // LOGOUT
    const logoutHandler = async () => {
        try {
            const res = await axios.get(
                "http://localhost:3000/api/v1/user/logout",
                {
                    withCredentials: true,
                }
            );

            if (res.data.success) {
                dispatch(setAuthUser(null));
                toast.success(res.data.message || "Logout successful");
                navigate("/login");
            }
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Logout failed"
            );
        }
    };

    return (
        <>
            {/* DESKTOP SIDEBAR */}
            <aside className="fixed left-0 top-16 z-40 hidden h-[calc(100vh-4rem)] .w-[250px] border-r border-gray-200 bg-white px-4 py-6 md:block">

                {/* NAVIGATION */}
                <nav className="flex flex-col gap-2">

                    {sidebarItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <button
                                key={item.name}
                                type="button"
                                onClick={item.action}
                                className={`relative flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left transition-all duration-200 ${item.active
                                        ? "bg-blue-50 font-bold text-blue-600"
                                        : "text-gray-700 hover:bg-gray-100"
                                    }`}
                            >
                                {item.name === "Profile" ? (
                                    <Avatar className="h-7 w-7">
                                        <AvatarImage
                                            src={user?.profilePicture}
                                            alt={user?.username || "Profile"}
                                        />
                                        <AvatarFallback>
                                            {user?.username?.[0]?.toUpperCase() || "U"}
                                        </AvatarFallback>
                                    </Avatar>
                                ) : (
                                    <Icon size={23} strokeWidth={2} />
                                )}

                                <span className="text-[15px]">
                                    {item.name}
                                </span>

                                {item.name === "Notifications" &&
                                    notifications.length > 0 && (
                                        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs text-white">
                                            {notifications.length}
                                        </span>
                                    )}
                            </button>
                        );
                    })}

                    {/* LOGOUT */}
                    <button
                        type="button"
                        onClick={logoutHandler}
                        className="mt-8 flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-gray-700 transition hover:bg-red-50 hover:text-red-600"
                    >
                        <LogOut size={23} />
                        <span className="text-[15px] font-medium">
                            Logout
                        </span>
                    </button>

                </nav>
            </aside>

            {/* CREATE POST */}
            <CreatePost
                open={createOpen}
                setOpen={setCreateOpen}
            />

            {/* SEARCH */}
            <SearchDialog
                open={searchOpen}
                setOpen={setSearchOpen}
            />

            {/* NOTIFICATIONS */}
            <Dialog
                open={notifOpen}
                onOpenChange={setNotifOpen}
            >
                <DialogContent className="rounded-2xl sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">
                            Notifications
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex max-h-80 flex-col gap-4 overflow-y-auto py-2">

                        {notifications.length === 0 ? (
                            <div className="py-10 text-center">
                                <Heart
                                    size={35}
                                    className="mx-auto mb-3 text-gray-300"
                                />

                                <p className="font-medium text-gray-700">
                                    No new notifications
                                </p>

                                <p className="mt-1 text-sm text-gray-400">
                                    When someone likes your post, you will see it here.
                                </p>
                            </div>
                        ) : (
                            notifications.map((n, i) => (
                                <div
                                    key={n._id || i}
                                    className="flex items-center gap-3 rounded-xl p-2 hover:bg-gray-50"
                                >
                                    <Avatar className="h-11 w-11">
                                        <AvatarImage
                                            src={n.userDetails?.profilePicture}
                                        />

                                        <AvatarFallback>
                                            {n.userDetails?.username?.[0]?.toUpperCase() || "U"}
                                        </AvatarFallback>
                                    </Avatar>

                                    <div className="text-sm">
                                        <p>
                                            <span className="font-bold">
                                                {n.userDetails?.username || "Someone"}
                                            </span>{" "}
                                            liked your post.
                                        </p>

                                        <span className="text-xs text-gray-400">
                                            New notification
                                        </span>
                                    </div>

                                    <Heart
                                        size={18}
                                        className="ml-auto fill-red-500 text-red-500"
                                    />
                                </div>
                            ))
                        )}

                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

export default Sidebar;
