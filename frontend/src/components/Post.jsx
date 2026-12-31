import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import {
    Bookmark,
    Heart,
    MessageCircle,
    MoreHorizontal,
    Music,
    Send,
    Volume2,
    VolumeX,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CommentDialog from "@/components/CommentDialog";
import { setPosts } from "@/redux/postSlice";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/v1/post`;

function Post({ post }) {
    const dispatch = useDispatch();
    const { user } = useSelector((store) => store.auth);
    const { posts } = useSelector((store) => store.post);

    const audioRef = useRef(null);

    const [text, setText] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [commentOpen, setCommentOpen] = useState(false);
    const [liked, setLiked] = useState(post.likes?.includes(user?._id) || false);
    const [likeCount, setLikeCount] = useState(post.likes?.length || 0);
    const [comments, setComments] = useState(post.comments || []);

    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);

    const music = post?.music;
    const hasSong = Boolean(music?.audioUrl);
    const startSec = Math.max(0, Number(music?.startTime) || 0);
    const clipSec = Math.max(5, Number(music?.duration) || 20);

    useEffect(() => {
        setIsPlaying(false);
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = startSec;
        }
    }, [music?.audioUrl, startSec]);

    useEffect(() => {
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
            }
        };
    }, []);

    const toggleSong = async () => {
        const audio = audioRef.current;
        if (!audio || !hasSong) return;

        if (isPlaying) {
            audio.pause();
            setIsPlaying(false);
            return;
        }

        try {
            if (audio.src !== music.audioUrl) {
                audio.src = music.audioUrl;
            }
            if (audio.currentTime < startSec || audio.currentTime >= startSec + clipSec) {
                audio.currentTime = startSec;
            }
            await audio.play();
            setIsPlaying(true);
        } catch (error) {
            console.error("Audio play error:", error);
            setIsPlaying(false);
            toast.error("Song play nahi ho paya");
        }
    };

    const handleTimeUpdate = () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.currentTime >= startSec + clipSec) {
            audio.currentTime = startSec;
        }
    };

    const toggleMute = async (e) => {
        e.stopPropagation();
        const audio = audioRef.current;
        if (!audio || !hasSong) return;

        if (!isPlaying) {
            await toggleSong();
            return;
        }

        audio.muted = !isMuted;
        setIsMuted(!isMuted);
    };

    const likeOrDislikeHandler = async () => {
        try {
            const action = liked ? "dislike" : "like";
            const res = await axios.get(`${API}/${post._id}/${action}`, {
                withCredentials: true,
            });
            if (res.data.success) {
                const newCount = liked ? likeCount - 1 : likeCount + 1;
                setLikeCount(newCount);
                setLiked(!liked);

                const updated = posts.map((p) =>
                    p._id === post._id
                        ? {
                            ...p,
                            likes: liked
                                ? p.likes.filter((id) => id !== user._id)
                                : [...p.likes, user._id],
                        }
                        : p
                );
                dispatch(setPosts(updated));
                toast.success(res.data.message);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Action failed");
        }
    };

    const commentHandler = async () => {
        if (!text.trim()) return;
        try {
            const res = await axios.post(
                `${API}/${post._id}/comment`,
                { text },
                {
                    headers: { "Content-Type": "application/json" },
                    withCredentials: true,
                }
            );
            if (res.data.success) {
                const updatedComments = [...comments, res.data.comment];
                setComments(updatedComments);
                dispatch(
                    setPosts(
                        posts.map((p) =>
                            p._id === post._id ? { ...p, comments: updatedComments } : p
                        )
                    )
                );
                toast.success(res.data.message);
                setText("");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Comment failed");
        }
    };

    const deletePostHandler = async () => {
        try {
            const res = await axios.post(
                `${API}/delete/${post._id}`,
                {},
                { withCredentials: true }
            );
            if (res.data.success) {
                dispatch(setPosts(posts.filter((p) => p._id !== post._id)));
                toast.success(res.data.message);
                setMenuOpen(false);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Delete failed");
        }
    };

    const bookmarkHandler = async () => {
        try {
            const res = await axios.post(
                `${API}/${post._id}/bookmarks`,
                {},
                { withCredentials: true }
            );
            if (res.data.success) toast.success(res.data.message);
        } catch (error) {
            toast.error(error.response?.data?.message || "Bookmark failed");
        }
    };

    return (
        <div className="mx-auto my-8 w-full max-w-md">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Avatar>
                        <AvatarImage src={post.author?.profilePicture} />
                        <AvatarFallback>
                            {post.author?.username?.[0]?.toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <h1 className="text-sm font-semibold">{post.author?.username}</h1>
                        {post.location && (
                            <p className="text-xs text-gray-500">{post.location}</p>
                        )}
                    </div>
                </div>

                <MoreHorizontal
                    className="cursor-pointer"
                    onClick={() => setMenuOpen(true)}
                />
                <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
                    <DialogContent className="flex flex-col items-center gap-2 text-center text-sm">
                        <DialogHeader>
                            <DialogTitle>Options</DialogTitle>
                        </DialogHeader>
                        <Button variant="ghost" onClick={bookmarkHandler}>
                            Add to favorites
                        </Button>
                        {user?._id === post.author?._id && (
                            <Button variant="ghost" onClick={deletePostHandler}>
                                Delete
                            </Button>
                        )}
                    </DialogContent>
                </Dialog>
            </div>

            <div className="relative my-2 aspect-square w-full overflow-hidden rounded-sm">
                <img
                    className="h-full w-full object-cover"
                    src={post.image}
                    alt="post"
                />

                {hasSong && (
                    <>
                        <audio
                            ref={audioRef}
                            src={music.audioUrl}
                            onTimeUpdate={handleTimeUpdate}
                            onEnded={() => setIsPlaying(false)}
                        />

                        <button
                            type="button"
                            onClick={toggleSong}
                            className="absolute left-3 top-3 flex max-w-[72%] items-center gap-2 rounded-full bg-black/65 px-3 py-1.5 text-left text-white backdrop-blur-md transition hover:bg-black/80"
                        >
                            <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 ${isPlaying ? "animate-pulse" : ""
                                    }`}
                            >
                                <Music className="h-3 w-3" />
                            </span>
                            <span className="truncate text-[11px] font-medium leading-tight">
                                {music.title || "Song"}
                                {music.artist ? ` • ${music.artist}` : ""}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={toggleMute}
                            aria-label={isPlaying && !isMuted ? "Mute song" : "Play or unmute song"}
                            className="absolute bottom-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md transition hover:bg-black/80"
                        >
                            {isPlaying && !isMuted ? (
                                <Volume2 className="h-3.5 w-3.5" />
                            ) : (
                                <VolumeX className="h-3.5 w-3.5" />
                            )}
                        </button>
                    </>
                )}
            </div>

            <div className="my-2 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Heart
                        onClick={likeOrDislikeHandler}
                        className={`cursor-pointer ${liked ? "fill-red-500 text-red-500" : "hover:text-gray-600"
                            }`}
                    />
                    <MessageCircle
                        onClick={() => setCommentOpen(true)}
                        className="cursor-pointer hover:text-gray-600"
                    />
                    <Send className="cursor-pointer hover:text-gray-600" />
                </div>
                <Bookmark
                    onClick={bookmarkHandler}
                    className="cursor-pointer hover:text-gray-600"
                />
            </div>

            <span className="block text-sm font-medium">{likeCount} likes</span>
            <p className="text-sm">
                <span className="mr-2 font-medium">{post.author?.username}</span>
                {post.caption}
            </p>

            {comments.length > 0 && (
                <span
                    onClick={() => setCommentOpen(true)}
                    className="cursor-pointer text-sm text-gray-400"
                >
                    View all {comments.length} comments
                </span>
            )}

            <CommentDialog open={commentOpen} setOpen={setCommentOpen} post={post} />

            <div className="flex items-center justify-between">
                <input
                    type="text"
                    placeholder="Add a comment..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full text-sm outline-none"
                />
                {text.trim() && (
                    <span
                        onClick={commentHandler}
                        className="cursor-pointer text-[#3BADF8]"
                    >
                        Post
                    </span>
                )}
            </div>
        </div>
    );
}

export default Post;