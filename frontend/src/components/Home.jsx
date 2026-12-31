
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import {
  Clapperboard,
  Home as HomeIcon,
  MessageCircle,
  Search,
} from "lucide-react";

import Feed from "@/components/Feed";
import RightSidebar from "@/components/RightSidebar";
import SearchDialog from "@/components/SearchDialog";
import StoryBar from "@/components/StoryBar";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

function Home() {
  const navigate = useNavigate();

  const { user } = useSelector((store) => store.auth);

  const [searchOpen, setSearchOpen] = useState(false);

  const myId = user?._id;

  const navBtn =
    "flex h-12 w-12 items-center justify-center rounded-full transition-all duration-200 hover:bg-gray-100 active:scale-95";

  return (
    <div className="min-h-screen w-full bg-gray-50 pb-16 md:pb-0">

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-350 gap-6 px-3 md:px-5 lg:px-6">

        {/* Feed Section */}
        <section className="min-w-0 flex-1">
          <StoryBar />
          <Feed />
        </section>

        {/* Right Sidebar */}
        <aside className="hidden w-[320px] shrink-0 xl:block">
          <RightSidebar />
        </aside>

      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-gray-200 bg-white px-2 py-2 shadow-lg md:hidden">

        {/* Home */}
        <button
          className={navBtn}
          onClick={() => navigate("/")}
          aria-label="Home"
        >
          <HomeIcon size={25} />
        </button>

        {/* Explore / Reels */}
        <button
          className={navBtn}
          onClick={() => navigate("/explore")}
          aria-label="Explore"
        >
          <Clapperboard size={25} />
        </button>

        {/* Messages */}
        <button
          className={navBtn}
          onClick={() => navigate("/chat")}
          aria-label="Messages"
        >
          <MessageCircle size={25} />
        </button>

        {/* Search */}
        <button
          className={navBtn}
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
        >
          <Search size={25} />
        </button>

        {/* Profile */}
        <button
          className={navBtn}
          onClick={() => {
            if (myId) {
              navigate(`/profile/${myId}`);
            }
          }}
          aria-label="Profile"
        >
          <Avatar className="h-8 w-8">
            <AvatarImage
              src={user?.profilePicture}
              alt={user?.username || "Profile"}
            />

            <AvatarFallback>
              {user?.username?.charAt(0)?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
        </button>

      </nav>

      {/* Search Dialog */}
      <SearchDialog
        open={searchOpen}
        setOpen={setSearchOpen}
      />

    </div>
  );
}

export default Home;
