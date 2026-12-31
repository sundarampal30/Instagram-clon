import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
    Bookmark,
    ChevronLeft,
    ChevronRight,
    Eye,
    Music,
    Pause,
    Play,
    Send,
    Trash2,
    Volume2,
    VolumeX,
    X,
} from "lucide-react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/v1/story`;

export default function StoryViewer({ groups = [], startGroup = 0, onClose, onChanged }) {
    const { user } = useSelector((store) => store.auth);

    const [groupIdx, setGroupIdx] = useState(startGroup);
    const [storyIdx, setStoryIdx] = useState(0);
    const [progress, setProgress] = useState(0);
    const [paused, setPaused] = useState(false);
    const [muted, setMuted] = useState(false);
    const [replyText, setReplyText] = useState("");
    const [sendingReply, setSendingReply] = useState(false);
    const [showViewers, setShowViewers] = useState(false);

    const audioRef = useRef(null);
    const videoRef = useRef(null);
    const viewedIdsRef = useRef(new Set());

    const activeGroup = groups[groupIdx] || null;
    const stories = activeGroup?.stories || [];
    const currentStory = stories[storyIdx] || null;

    const storyDurationSec =
        currentStory?.music?.audioUrl && Number(currentStory?.music?.duration) > 0
            ? Number(currentStory.music.duration)
            : currentStory?.mediaType === "video"
                ? 15
                : 7;

    const musicStartSec = Math.max(0, Number(currentStory?.music?.startTime) || 0);

    const isOwnStory =
        Boolean(activeGroup?.isOwn) ||
        (user?._id &&
            activeGroup?.author?._id &&
            String(user._id) === String(activeGroup.author._id));

    useEffect(() => {
        setGroupIdx(Math.max(0, Math.min(startGroup, Math.max(0, groups.length - 1))));
        setStoryIdx(0);
        setProgress(0);
        setShowViewers(false);
    }, [startGroup, groups.length]);

    const goNextStory = () => {
        if (storyIdx + 1 < stories.length) {
            setStoryIdx((prev) => prev + 1);
            setProgress(0);
            setShowViewers(false);
            return;
        }

        if (groupIdx + 1 < groups.length) {
            setGroupIdx((prev) => prev + 1);
            setStoryIdx(0);
            setProgress(0);
            setShowViewers(false);
            return;
        }

        onClose?.();
    };

    const goPrevStory = () => {
        if (storyIdx > 0) {
            setStoryIdx((prev) => prev - 1);
            setProgress(0);
            setShowViewers(false);
            return;
        }

        if (groupIdx > 0) {
            const prevGroup = groups[groupIdx - 1];
            const lastStoryIdx = Math.max(0, (prevGroup?.stories?.length || 1) - 1);
            setGroupIdx((prev) => prev - 1);
            setStoryIdx(lastStoryIdx);
            setProgress(0);
            setShowViewers(false);
        }
    };

    // Mark story viewed once per session
    useEffect(() => {
        if (!currentStory?._id) return;
        if (viewedIdsRef.current.has(currentStory._id)) return;
        viewedIdsRef.current.add(currentStory._id);

        axios
            .post(`${API}/${currentStory._id}/view`, {}, { withCredentials: true })
            .catch(() => { });
    }, [currentStory?._id]);

    // Sync audio & video with active story, pause/resume, and mute
    useEffect(() => {
        const audio = audioRef.current;
        const video = videoRef.current;

        setProgress(0);

        if (video) {
            video.currentTime = 0;
            video.muted = muted;
            if (!paused && currentStory?.mediaType === "video") {
                video.play().catch(() => { });
            } else {
                video.pause();
            }
        }

        if (!audio) return;

        if (!currentStory?.music?.audioUrl) {
            audio.pause();
            audio.removeAttribute("src");
            return;
        }

        audio.src = currentStory.music.audioUrl;
        audio.muted = muted;
        audio.currentTime = musicStartSec;

        if (!paused) {
            audio.play().catch(() => { });
        } else {
            audio.pause();
        }
    }, [currentStory?._id, groupIdx, storyIdx, paused, muted, musicStartSec]);

    // Clean up media on unmount
    useEffect(() => {
        return () => {
            audioRef.current?.pause();
            videoRef.current?.pause();
        };
    }, []);

    // Progress timer
    useEffect(() => {
        if (!currentStory || paused || showViewers) return;

        const totalMs = storyDurationSec * 1000;
        const tickMs = 50;
        const step = (tickMs / totalMs) * 100;

        const timer = setInterval(() => {
            setProgress((prev) => {
                const next = prev + step;
                if (next >= 100) {
                    clearInterval(timer);
                    setTimeout(() => goNextStory(), 0);
                    return 100;
                }
                return next;
            });
        }, tickMs);

        return () => clearInterval(timer);
    }, [currentStory?._id, storyDurationSec, paused, showViewers, groupIdx, storyIdx]);

    const handleAudioTimeUpdate = () => {
        const audio = audioRef.current;
        if (!audio || !currentStory?.music?.audioUrl) return;

        const clipLen = Number(currentStory.music.duration) || storyDurationSec;
        const maxSec = musicStartSec + clipLen;
        if (audio.currentTime >= maxSec) {
            audio.currentTime = musicStartSec;
        }
    };

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyText.trim() || !currentStory?._id || sendingReply) return;

        try {
            setSendingReply(true);
            const res = await axios.post(
                `${API}/${currentStory._id}/reply`,
                { message: replyText.trim() },
                { withCredentials: true }
            );
            toast.success(res.data?.message || "Reply sent");
            setReplyText("");
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to send reply");
        } finally {
            setSendingReply(false);
        }
    };

    const handleHighlight = async () => {
        if (!currentStory?._id) return;
        try {
            const res = await axios.post(
                `${API}/${currentStory._id}/highlight`,
                {},
                { withCredentials: true }
            );
            toast.success(res.data?.message || "Added to Highlight");
            onChanged?.();
        } catch (err) {
            toast.error(err.response?.data?.message || "Highlight failed");
        }
    };

    const handleDelete = async () => {
        if (!currentStory?._id) return;
        try {
            await axios.delete(`${API}/${currentStory._id}`, {
                withCredentials: true,
            });
            toast.success("Story deleted");
            onChanged?.();
            goNextStory();
        } catch (err) {
            toast.error(err.response?.data?.message || "Delete failed");
        }
    };

    if (!currentStory) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 sm:p-4">
            <audio
                ref={audioRef}
                onTimeUpdate={handleAudioTimeUpdate}
                onEnded={() => {
                    if (audioRef.current && currentStory?.music?.audioUrl) {
                        audioRef.current.currentTime = musicStartSec;
                        if (!paused) audioRef.current.play().catch(() => { });
                    }
                }}
            />

            {/* Previous Group Button */}
            {groupIdx > 0 && (
                <button
                    type="button"
                    onClick={goPrevStory}
                    aria-label="Previous story"
                    className="hidden sm:flex mr-3 h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                    <ChevronLeft className="h-6 w-6" />
                </button>
            )}

            {/* Story Card */}
            <div className="relative flex h-[88vh] max-h-[820px] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-neutral-950 text-white shadow-2xl">
                {/* Top Progress Bars */}
                <div className="z-20 flex gap-1.5 px-3 pt-3">
                    {stories.map((s, idx) => {
                        const widthPct =
                            idx < storyIdx ? 100 : idx === storyIdx ? progress : 0;
                        return (
                            <div
                                key={s._id || idx}
                                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
                            >
                                <div
                                    className="h-full bg-white transition-all duration-75"
                                    style={{ width: `${widthPct}%` }}
                                />
                            </div>
                        );
                    })}
                </div>

                {/* Header */}
                <div className="z-20 flex items-center justify-between gap-2 px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <img
                            src={activeGroup?.author?.profilePicture || ""}
                            alt={activeGroup?.author?.username || "User"}
                            className="h-9 w-9 shrink-0 rounded-full border border-white/40 object-cover bg-neutral-800"
                        />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                                {activeGroup?.author?.username || "User"}
                            </p>
                            {currentStory?.music?.title && (
                                <p className="flex items-center gap-1 truncate text-[11px] text-pink-300">
                                    <Music className="h-3 w-3 shrink-0" />
                                    <span className="truncate">
                                        {currentStory.music.title}
                                        {currentStory.music.artist
                                            ? ` • ${currentStory.music.artist}`
                                            : ""}
                                    </span>
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setPaused((p) => !p)}
                            aria-label={paused ? "Resume" : "Pause"}
                            className="rounded-full p-1.5 hover:bg-white/15"
                        >
                            {paused ? (
                                <Play className="h-4 w-4" />
                            ) : (
                                <Pause className="h-4 w-4" />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setMuted((m) => !m)}
                            aria-label={muted ? "Unmute" : "Mute"}
                            className="rounded-full p-1.5 hover:bg-white/15"
                        >
                            {muted ? (
                                <VolumeX className="h-4 w-4" />
                            ) : (
                                <Volume2 className="h-4 w-4" />
                            )}
                        </button>

                        {isOwnStory && (
                            <>
                                <button
                                    type="button"
                                    onClick={handleHighlight}
                                    title="Highlight story"
                                    aria-label="Highlight story"
                                    className="rounded-full p-1.5 hover:bg-white/15"
                                >
                                    <Bookmark
                                        className={`h-4 w-4 ${currentStory?.isHighlight
                                                ? "fill-yellow-400 text-yellow-400"
                                                : ""
                                            }`}
                                    />
                                </button>

                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    title="Delete story"
                                    aria-label="Delete story"
                                    className="rounded-full p-1.5 text-red-400 hover:bg-white/15"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close viewer"
                            className="rounded-full p-1.5 hover:bg-white/15"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                {/* Story Media + Tap Zones */}
                <div className="relative flex flex-1 items-center justify-center bg-black">
                    <button
                        type="button"
                        onClick={goPrevStory}
                        aria-label="Previous"
                        className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer"
                    />
                    <button
                        type="button"
                        onClick={goNextStory}
                        aria-label="Next"
                        className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-pointer"
                    />

                    {currentStory.mediaType === "video" ? (
                        <video
                            ref={videoRef}
                            src={currentStory.image}
                            playsInline
                            className="max-h-full max-w-full object-contain"
                        />
                    ) : (
                        <img
                            src={currentStory.image}
                            alt={currentStory.caption || "Story"}
                            className="max-h-full max-w-full object-contain"
                        />
                    )}

                    {currentStory.caption && (
                        <div className="pointer-events-none absolute inset-x-4 bottom-20 z-20 rounded-xl bg-black/60 px-3.5 py-2 text-center text-sm">
                            {currentStory.caption}
                        </div>
                    )}
                </div>

                {/* Bottom Bar: Reply for Others / Viewers for Own Story */}
                <div className="z-20 bg-gradient-to-t from-black via-black/85 to-transparent p-3">
                    {isOwnStory ? (
                        <div>
                            <button
                                type="button"
                                onClick={() => setShowViewers((v) => !v)}
                                className="flex items-center gap-1.5 text-xs font-medium text-white/90 hover:text-white"
                            >
                                <Eye className="h-4 w-4" />
                                <span>
                                    {currentStory.viewCount ??
                                        currentStory.viewers?.length ??
                                        0}{" "}
                                    views
                                </span>
                            </button>

                            {showViewers && (
                                <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto rounded-xl bg-neutral-900 p-2.5 text-xs">
                                    {(currentStory.viewers || []).length === 0 ? (
                                        <p className="text-neutral-400">No viewers yet</p>
                                    ) : (
                                        currentStory.viewers.map((v, i) => (
                                            <div
                                                key={v._id || i}
                                                className="flex items-center gap-2"
                                            >
                                                <img
                                                    src={v.profilePicture || ""}
                                                    alt={v.username || "Viewer"}
                                                    className="h-6 w-6 rounded-full object-cover bg-neutral-800"
                                                />
                                                <span>{v.username || "User"}</span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <form onSubmit={handleReply} className="flex items-center gap-2">
                            <input
                                type="text"
                                value={replyText}
                                onFocus={() => setPaused(true)}
                                onBlur={() => setPaused(false)}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder={`Reply to ${activeGroup?.author?.username || "story"}...`}
                                className="flex-1 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs text-white placeholder:text-white/60 outline-none focus:border-white/50"
                            />
                            <button
                                type="submit"
                                disabled={!replyText.trim() || sendingReply}
                                aria-label="Send reply"
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0095F6] text-white disabled:opacity-50"
                            >
                                <Send className="h-4 w-4" />
                            </button>
                        </form>
                    )}
                </div>
            </div>

            {/* Next Group Button */}
            {groupIdx + 1 < groups.length && (
                <button
                    type="button"
                    onClick={goNextStory}
                    aria-label="Next story"
                    className="hidden sm:flex ml-3 h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                    <ChevronRight className="h-6 w-6" />
                </button>
            )}
        </div>
    );
}