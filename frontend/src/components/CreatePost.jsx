import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { ImagePlus, Loader2, Music, Pause, Play, Search, X } from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";

import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readFileAsDataURL } from "@/lib/utils";
import { setPosts } from "@/redux/postSlice";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/v1/post/addpost`;
const DURATION_OPTIONS = [15, 20, 30];

const CreatePost = ({ open, setOpen }) => {
    const imageRef = useRef(null);
    const previewAudioRef = useRef(null);
    const dispatch = useDispatch();

    const { user } = useSelector((store) => store.auth);
    const posts = useSelector((store) => store.post?.posts || []);

    const [file, setFile] = useState(null);
    const [caption, setCaption] = useState("");
    const [imagePreview, setImagePreview] = useState("");
    const [loading, setLoading] = useState(false);

    const [searchQuery, setSearchQuery] = useState("");
    const [songs, setSongs] = useState([]);
    const [searching, setSearching] = useState(false);
    const [selectedMusic, setSelectedMusic] = useState(null);
    const [clipDuration, setClipDuration] = useState(20);
    const [startTime, setStartTime] = useState(0);
    const [playingPreviewUrl, setPlayingPreviewUrl] = useState("");

    const [taggedInput, setTaggedInput] = useState("");
    const [collabInput, setCollabInput] = useState("");
    const [location, setLocation] = useState("");
    const [poll, setPoll] = useState({
        question: "",
        options: ["", ""],
    });
    const [prompt, setPrompt] = useState("");
    const [hashtags, setHashtags] = useState("");
    const [audience, setAudience] = useState("public");

    const [postSettings, setPostSettings] = useState({
        allowComments: true,
        hideLikeCount: false,
        altText: "",
    });

    const stopPreview = () => {
        const audio = previewAudioRef.current;
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
        setPlayingPreviewUrl("");
    };

    useEffect(() => {
        if (!open) return;

        const q = searchQuery.trim();
        if (!q) {
            setSongs([]);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                setSearching(true);
                const res = await axios.get("https://itunes.apple.com/search", {
                    params: {
                        term: q,
                        media: "music",
                        entity: "song",
                        limit: 12,
                    },
                    signal: controller.signal,
                });

                const tracks = (res.data?.results || [])
                    .filter((item) => item.previewUrl && item.trackName)
                    .map((item) => ({
                        title: item.trackName,
                        artist: item.artistName || "Unknown Artist",
                        audioUrl: item.previewUrl,
                        thumbnail: item.artworkUrl100 || item.artworkUrl60 || "",
                    }));

                setSongs(tracks);
            } catch (err) {
                if (err?.code !== "ERR_CANCELED") {
                    setSongs([]);
                }
            } finally {
                setSearching(false);
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [searchQuery, open]);

    useEffect(() => {
        if (!open) stopPreview();
        return () => stopPreview();
    }, [open]);

    const togglePreview = async (e, track) => {
        e.stopPropagation();
        const audio = previewAudioRef.current;
        if (!audio || !track?.audioUrl) return;

        if (playingPreviewUrl === track.audioUrl) {
            stopPreview();
            return;
        }

        try {
            audio.src = track.audioUrl;
            audio.currentTime = Number(startTime) || 0;
            await audio.play();
            setPlayingPreviewUrl(track.audioUrl);
        } catch {
            setPlayingPreviewUrl("");
            toast.error("Preview play nahi ho paya");
        }
    };

    const fileChangeHandler = async (e) => {
        const selected = e.target.files?.[0];
        if (!selected) return;

        if (!selected.type.startsWith("image/")) {
            toast.error("Please select a valid image");
            return;
        }

        setFile(selected);

        try {
            const preview = await readFileAsDataURL(selected);
            setImagePreview(preview);
        } catch (error) {
            console.error(error);
            toast.error("Unable to preview image");
        }
    };

    const resetForm = () => {
        stopPreview();
        setFile(null);
        setCaption("");
        setImagePreview("");
        setSearchQuery("");
        setSongs([]);
        setSelectedMusic(null);
        setClipDuration(20);
        setStartTime(0);
        setTaggedInput("");
        setCollabInput("");
        setLocation("");
        setPoll({ question: "", options: ["", ""] });
        setPrompt("");
        setHashtags("");
        setAudience("public");

        setPostSettings({
            allowComments: true,
            hideLikeCount: false,
            altText: "",
        });

        if (imageRef.current) {
            imageRef.current.value = "";
        }
    };

    const createPostHandler = async () => {
        if (!file) {
            toast.error("Please select an image");
            return;
        }

        stopPreview();

        const taggedUsers = taggedInput
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);

        const collaborators = collabInput
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);

        const validOptions = poll.options.map((opt) => opt.trim()).filter(Boolean);
        const cleanPoll =
            poll.question.trim() && validOptions.length >= 2
                ? { question: poll.question.trim(), options: validOptions }
                : { question: "", options: [] };

        const formData = new FormData();
        formData.append("caption", caption.trim());
        formData.append("image", file);
        formData.append("taggedUsers", JSON.stringify(taggedUsers));
        formData.append("collaborators", JSON.stringify(collaborators));
        formData.append("location", location.trim());
        formData.append("poll", JSON.stringify(cleanPoll));
        formData.append("prompt", prompt.trim());
        formData.append(
            "hashtags",
            JSON.stringify(
                hashtags
                    .split(",")
                    .map((tag) => tag.trim().replace(/^#/, ""))
                    .filter(Boolean)
            )
        );
        formData.append("audience", audience);
        formData.append("postSettings", JSON.stringify(postSettings));

        if (selectedMusic?.audioUrl) {
            formData.append(
                "music",
                JSON.stringify({
                    ...selectedMusic,
                    duration: Number(clipDuration) || 20,
                    startTime: Math.max(0, Number(startTime) || 0),
                })
            );
        }

        try {
            setLoading(true);

            const res = await axios.post(API_URL, formData, {
                withCredentials: true,
            });

            if (res.data?.success) {
                if (res.data.post) {
                    dispatch(setPosts([res.data.post, ...posts]));
                }
                toast.success(res.data.message || "Post created successfully");
                resetForm();
                setOpen(false);
            } else {
                toast.error(res.data?.message || "Unable to create post");
            }
        } catch (error) {
            console.error("Create Post Error:", error);
            toast.error(
                error.response?.data?.message || "Unable to create post"
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(value) => {
                setOpen(value);
                if (!value) resetForm();
            }}
        >
            <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
                <audio
                    ref={previewAudioRef}
                    onTimeUpdate={(e) => {
                        const maxEnd = (Number(startTime) || 0) + (Number(clipDuration) || 20);
                        if (e.currentTarget.currentTime >= maxEnd) {
                            e.currentTarget.currentTime = Number(startTime) || 0;
                        }
                    }}
                    onEnded={() => setPlayingPreviewUrl("")}
                />

                <DialogHeader>
                    <DialogTitle className="text-center text-lg font-semibold">
                        Create New Post
                    </DialogTitle>
                </DialogHeader>

                {/* Profile */}
                <div className="flex items-center gap-3">
                    <Avatar>
                        <AvatarImage src={user?.profilePicture} />
                        <AvatarFallback>
                            {user?.username?.[0]?.toUpperCase() || "U"}
                        </AvatarFallback>
                    </Avatar>

                    <div>
                        <h1 className="text-sm font-semibold">
                            {user?.username}
                        </h1>
                        <p className="text-xs text-gray-500">
                            {user?.bio || "Share your moment"}
                        </p>
                    </div>
                </div>

                {/* Caption */}
                <Textarea
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Write a caption..."
                    className="min-h-[100px] resize-none"
                />

                {/* Image Preview */}
                {imagePreview && (
                    <div className="relative h-64 overflow-hidden rounded-lg">
                        <img
                            src={imagePreview}
                            alt="Post preview"
                            className="h-full w-full object-cover"
                        />

                        <Button
                            type="button"
                            size="icon"
                            variant="destructive"
                            className="absolute right-2 top-2"
                            onClick={() => {
                                setFile(null);
                                setImagePreview("");
                                if (imageRef.current) imageRef.current.value = "";
                            }}
                        >
                            <X size={18} />
                        </Button>
                    </div>
                )}

                {/* Image Upload */}
                <input
                    ref={imageRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={fileChangeHandler}
                />

                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => imageRef.current?.click()}
                >
                    <ImagePlus className="mr-2 h-4 w-4" />
                    Select Image
                </Button>

                {/* Song / Music */}
                <div className="border-t pt-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-1.5 font-semibold">
                            <Music className="h-4 w-4 text-pink-600" />
                            Add Song
                        </h3>

                        {selectedMusic && (
                            <button
                                type="button"
                                onClick={() => {
                                    stopPreview();
                                    setSelectedMusic(null);
                                    setStartTime(0);
                                }}
                                className="text-xs font-medium text-red-600 hover:underline"
                            >
                                Remove
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 rounded-md border px-3 py-2">
                        <Search className="h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search song or artist..."
                            className="w-full bg-transparent text-xs outline-none"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    {selectedMusic && (
                        <div className="space-y-2 rounded-lg border border-pink-200 bg-pink-50 p-3">
                            <div className="flex items-center gap-3">
                                {selectedMusic.thumbnail && (
                                    <img
                                        src={selectedMusic.thumbnail}
                                        alt={selectedMusic.title}
                                        className="h-9 w-9 rounded object-cover"
                                    />
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold text-gray-900">
                                        {selectedMusic.title}
                                    </p>
                                    <p className="truncate text-[11px] text-gray-600">
                                        {selectedMusic.artist} • {clipDuration}s clip
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium text-gray-700">
                                    Song length:
                                </span>
                                <div className="flex items-center gap-1.5">
                                    {DURATION_OPTIONS.map((sec) => (
                                        <button
                                            key={sec}
                                            type="button"
                                            onClick={() => setClipDuration(sec)}
                                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${clipDuration === sec
                                                    ? "bg-pink-600 text-white"
                                                    : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                                                }`}
                                        >
                                            {sec}s
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <label
                                    htmlFor="post-start-sec"
                                    className="text-[11px] font-medium text-gray-700"
                                >
                                    Start second:
                                </label>
                                <input
                                    id="post-start-sec"
                                    type="number"
                                    min={0}
                                    max={25}
                                    value={startTime}
                                    onChange={(e) =>
                                        setStartTime(
                                            Math.min(25, Math.max(0, Number(e.target.value) || 0))
                                        )
                                    }
                                    className="w-20 rounded border bg-white px-2 py-1 text-right text-xs outline-none"
                                />
                            </div>
                        </div>
                    )}

                    {searchQuery.trim() && (
                        <div className="max-h-40 space-y-1.5 overflow-y-auto">
                            {searching ? (
                                <p className="py-2 text-center text-xs text-gray-500">
                                    Searching songs...
                                </p>
                            ) : songs.length === 0 ? (
                                <p className="py-2 text-center text-xs text-gray-500">
                                    No songs found
                                </p>
                            ) : (
                                songs.map((track) => {
                                    const isSelected = selectedMusic?.audioUrl === track.audioUrl;
                                    const isPlaying = playingPreviewUrl === track.audioUrl;

                                    return (
                                        <div
                                            key={`${track.title}-${track.audioUrl}`}
                                            onClick={() =>
                                                setSelectedMusic(isSelected ? null : track)
                                            }
                                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border p-2 text-xs transition ${isSelected
                                                    ? "border-pink-600 bg-pink-50"
                                                    : "border-gray-200 hover:bg-gray-50"
                                                }`}
                                        >
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                {track.thumbnail && (
                                                    <img
                                                        src={track.thumbnail}
                                                        alt={track.title}
                                                        className="h-9 w-9 shrink-0 rounded object-cover"
                                                    />
                                                )}
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold text-gray-900">
                                                        {track.title}
                                                    </p>
                                                    <p className="truncate text-[11px] text-gray-500">
                                                        {track.artist}
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={(e) => togglePreview(e, track)}
                                                aria-label={isPlaying ? "Pause preview" : "Play preview"}
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-800 hover:bg-gray-200"
                                            >
                                                {isPlaying ? (
                                                    <Pause className="h-3.5 w-3.5" />
                                                ) : (
                                                    <Play className="h-3.5 w-3.5" />
                                                )}
                                            </button>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </div>

                {/* Tag People */}
                <div className="border-t pt-4 space-y-2">
                    <h3 className="font-semibold">Tag People</h3>
                    <Input
                        placeholder="Enter usernames separated by commas"
                        value={taggedInput}
                        onChange={(e) => setTaggedInput(e.target.value)}
                    />
                </div>

                {/* Location */}
                <div className="border-t pt-4 space-y-2">
                    <h3 className="font-semibold">Add Location</h3>
                    <Input
                        placeholder="Enter location"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                    />
                </div>

                {/* Collaborators */}
                <div className="border-t pt-4 space-y-2">
                    <h3 className="font-semibold">Add Collaborators</h3>
                    <Input
                        placeholder="Enter usernames separated by commas"
                        value={collabInput}
                        onChange={(e) => setCollabInput(e.target.value)}
                    />
                </div>

                {/* Poll */}
                <div className="border-t pt-4 space-y-2">
                    <h3 className="font-semibold">Create Poll</h3>
                    <Input
                        placeholder="Poll question"
                        value={poll.question}
                        onChange={(e) =>
                            setPoll({ ...poll, question: e.target.value })
                        }
                    />

                    {poll.options.map((option, index) => (
                        <Input
                            key={index}
                            placeholder={`Option ${index + 1}`}
                            value={option}
                            onChange={(e) => {
                                const options = [...poll.options];
                                options[index] = e.target.value;
                                setPoll({ ...poll, options });
                            }}
                        />
                    ))}

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                            setPoll({
                                ...poll,
                                options: [...poll.options, ""],
                            })
                        }
                    >
                        + Add Option
                    </Button>
                </div>

                {/* Prompt */}
                <div className="border-t pt-4 space-y-2">
                    <h3 className="font-semibold">Add Prompt</h3>
                    <Input
                        placeholder="Write a prompt"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                    />
                </div>

                {/* Hashtags */}
                <div className="border-t pt-4 space-y-2">
                    <h3 className="font-semibold">Hashtags</h3>
                    <Input
                        placeholder="#coding, #technology, #react"
                        value={hashtags}
                        onChange={(e) => setHashtags(e.target.value)}
                    />
                </div>

                {/* Audience */}
                <div className="border-t pt-4 space-y-2">
                    <h3 className="font-semibold">Post Audience</h3>
                    <select
                        value={audience}
                        onChange={(e) => setAudience(e.target.value)}
                        className="w-full rounded-md border p-2 bg-background"
                    >
                        <option value="public">Public</option>
                        <option value="followers">Followers</option>
                        <option value="private">Private</option>
                    </select>
                </div>

                {/* Post Settings */}
                <div className="border-t pt-4 space-y-3">
                    <h3 className="font-semibold">Post Settings</h3>

                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={postSettings.allowComments}
                            onChange={(e) =>
                                setPostSettings({
                                    ...postSettings,
                                    allowComments: e.target.checked,
                                })
                            }
                        />
                        Allow Comments
                    </label>

                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={postSettings.hideLikeCount}
                            onChange={(e) =>
                                setPostSettings({
                                    ...postSettings,
                                    hideLikeCount: e.target.checked,
                                })
                            }
                        />
                        Hide Like Count
                    </label>

                    <Textarea
                        placeholder="Image alt text"
                        value={postSettings.altText}
                        onChange={(e) =>
                            setPostSettings({
                                ...postSettings,
                                altText: e.target.value,
                            })
                        }
                    />
                </div>

                {/* Share */}
                <Button
                    onClick={createPostHandler}
                    disabled={loading || !file}
                    className="w-full bg-[#0095F6] hover:bg-[#1877d2]"
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Creating Post...
                        </>
                    ) : (
                        "Share Post"
                    )}
                </Button>
            </DialogContent>
        </Dialog>
    );
};

export default CreatePost;