
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";

function MainLayout() {
    const location = useLocation();

    const isChatPage = location.pathname === "/chat";

    return (
        <div className="min-h-screen bg-gray-50">

            {/* TOP NAVBAR */}
            <Navbar />

            {/* SIDEBAR */}
            <Sidebar />

            {/* MAIN CONTENT */}
            <main
                className={`
                    ml-[16%]
                    pt-16
                    min-h-screen
                    ${isChatPage ? "px-4" : "px-6"}
                `}
            >
                <Outlet />
            </main>

        </div>
    );
}

export default MainLayout;
