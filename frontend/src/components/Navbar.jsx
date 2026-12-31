
import React from "react";
import {
    Home,
    Search,
    PlusSquare,
    Heart,
    User,
    Menu
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

export default function Navbar() {
    const navigate = useNavigate();

    return (
        <nav className="fixed left-0 top-0 h-screen w-64 bg-write text-white border-r border-gray-800 p-5">
            <div className="flex flex-col gap-7">
                <Link to="/" className="flex gap-4 items-center">
                    <Home size={25} /> Home
                </Link>
                <Link to="/search" className="flex gap-4 items-center">
                    <Search size={25} /> Search
                </Link>
                <button
                    onClick={() => navigate("/create")}
                    className="flex gap-4 items-center text-left"
                >
                    <PlusSquare size={25} /> Create
                </button>
                <Link to="/notifications" className="flex gap-4 items-center">
                    <Heart size={25} /> Notifications
                </Link>
                <Link to="/profile" className="flex gap-4 items-center">
                    <User size={25} /> Profile
                </Link>
                <button className="flex gap-4 items-center">
                    <Menu size={25} /> More
                </button>

            </div>
        </nav>
    );
}
