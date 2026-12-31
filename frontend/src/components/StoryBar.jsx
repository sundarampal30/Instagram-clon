import { useState } from "react";
import { useSelector } from "react-redux";
import { Plus } from "lucide-react";

import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";

import useGetStories from "@/hooks/useGetStories";
import CreateStory from "@/components/CreateStory";
import StoryViewer from "@/components/StoryViewer";

const EMPTY_LIST = [];

const getGroupId = (group) => {
    if (!group) return "";
    if (typeof group.author === "string") return group.author;
    return String(group.author?._id || group._id || "");
};

function StoryBar() {
    const { refetch } = useGetStories();

    const groups = useSelector(
        (store) => store.story?.stories ?? EMPTY_LIST
    );

    const { user } = useSelector((store) => store.auth);

    const [createOpen, setCreateOpen] = useState(false);
    const [viewIndex, setViewIndex] = useState(null);

    const currentUserId = String(user?._id || "");

    const ownGroupIndex = groups.findIndex(
        (g) =>
            Boolean(g?.isOwn) ||
            (currentUserId && getGroupId(g) === currentUserId)
    );
    const ownGroup = ownGroupIndex !== -1 ? groups[ownGroupIndex] : null;

    const otherGroups = groups.filter((_, idx) => idx !== ownGroupIndex);

    const ringClass = (g) =>
        g?.hasUnseen
            ? "bg-gradient-to-tr from-yellow-400 via-red-500 to-fuchsia-600"
            : "bg-gray-300 dark:bg-gray-600";

    const handleOpenGroup = (targetGroup) => {
        const targetId = getGroupId(targetGroup);
        const idx = groups.findIndex(
            (item, i) =>
                item === targetGroup ||
                (targetId && getGroupId(item) === targetId) ||
                (!targetId && otherGroups[i] === targetGroup)
        );

        if (idx !== -1 && Array.isArray(groups[idx]?.stories) && groups[idx].stories.length > 0) {
            setViewIndex(idx);
        }
    };

    const handleCloseViewer = () => {
        setViewIndex(null);
        refetch?.();
    };

    return (
        <div className="flex gap-4 overflow-x-auto px-4 py-3">
            {/* Your Story */}
            <div
                className="flex shrink-0 cursor-pointer flex-col items-center gap-1"
                onClick={() => {
                    if (ownGroup?.stories?.length > 0) {
                        setViewIndex(ownGroupIndex);
                    } else {
                        setCreateOpen(true);
                    }
                }}
            >
                <div className="relative">
                    <div
                        className={`rounded-full p-[2px] ${ownGroup ? ringClass(ownGroup) : "bg-gray-200"
                            }`}
                    >
                        <div className="rounded-full bg-background p-[2px]">
                            <Avatar className="h-14 w-14">
                                <AvatarImage src={user?.profilePicture} />
                                <AvatarFallback>
                                    {user?.username?.[0]?.toUpperCase() || "U"}
                                </AvatarFallback>
                            </Avatar>
                        </div>
                    </div>

                    <button
                        type="button"
                        aria-label="Add story"
                        onClick={(e) => {
                            e.stopPropagation();
                            setCreateOpen(true);
                        }}
                        className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-background bg-[#0095F6] text-white"
                    >
                        <Plus className="h-3 w-3" />
                    </button>
                </div>

                <span className="max-w-16 truncate text-xs">
                    Your story
                </span>
            </div>

            {/* Other users' stories */}
            {otherGroups.map((g, idx) => {
                const authorObj = typeof g.author === "object" ? g.author : null;
                return (
                    <div
                        key={getGroupId(g) || idx}
                        className="flex shrink-0 cursor-pointer flex-col items-center gap-1"
                        onClick={() => handleOpenGroup(g)}
                    >
                        <div className={`rounded-full p-[2px] ${ringClass(g)}`}>
                            <div className="rounded-full bg-background p-[2px]">
                                <Avatar className="h-14 w-14">
                                    <AvatarImage src={authorObj?.profilePicture} />
                                    <AvatarFallback>
                                        {authorObj?.username?.[0]?.toUpperCase() || "U"}
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                        </div>

                        <span className="max-w-16 truncate text-xs">
                            {authorObj?.username || "User"}
                        </span>
                    </div>
                );
            })}

            <CreateStory
                open={createOpen}
                setOpen={setCreateOpen}
                onCreated={refetch}
            />

            {viewIndex !== null && groups[viewIndex]?.stories?.length > 0 && (
                <StoryViewer
                    groups={groups}
                    startGroup={viewIndex}
                    onClose={handleCloseViewer}
                    onChanged={refetch}
                />
            )}
        </div>
    );
}

export default StoryBar;