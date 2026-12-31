import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ImagePlus, Music, Pause, Play, Search, X } from "lucide-react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/v1/story`;
const DURATION_OPTIONS = [15, 20, 30];

export default function CreateStory({ open, setOpen, onCreated }) {
    const [file, setFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [mediaType, setMediaType] = useState("image");
    const [caption, setCaption] = useState("");

    const [searchQuery, setSearchQuery] = useState("");
    const [songs, setSongs] = useState([]);
    const [searching, setSearching] = useState(false);
    const [selectedMusic, setSelectedMusic] = useState(null);
    const [clipDuration, setClipDuration] = useState(20);
    const [startTime, setStartTime] = useState(0);
    const [playingPreviewUrl, setPlayingPreviewUrl] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const previewAudioRef = useRef(null);

    useEffect(() => {
        if (!file) {
            setPreviewUrl("");
            return;
        }

        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        setMediaType(file.type.startsWith("video/") ? "video" : "image");

        return () => URL.revokeObjectURL(url);
    }, [file]);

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

    const stopPreview = () => {
        const audio = previewAudioRef.current;
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
        setPlayingPreviewUrl("");
    };

    useEffect(() => {
        if (!open) stopPreview();
        return () => stopPreview();
    }, [open]);

    if (!open) return null;

    const resetAndClose = () => {
        stopPreview();
        setFile(null);
        setPreviewUrl("");
        setMediaType("image");
        setCaption("");
        setSearchQuery("");
        setSongs([]);
        setSelectedMusic(null);
        setClipDuration(20);
        setStartTime(0);
        setOpen?.(false);
    };

    const handleFileChange = (e) => {
        const chosen = e.target.files?.[0];
        if (!chosen) return;

        const isImage = chosen.type.startsWith("image/");
        const isVideo = chosen.type.startsWith("video/");

        if (!isImage && !isVideo) {
            toast.error("Please select an image or video file");
            return;
        }

        setFile(chosen);
    };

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

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!file) {
            toast.error("Please select a photo or video");
            return;
        }

        stopPreview();

        const formData = new FormData();
        formData.append("media", file);
        formData.append("caption", caption.trim());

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
            setSubmitting(true);

            const res = await axios.post(`${API}/create`, formData, {
                withCredentials: true,
            });

            if (res.data?.success) {
                toast.success(res.data.message || "Story shared");
                onCreated?.();
                resetAndClose();
            } else {
                toast.error(res.data?.message || "Failed to share story");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Story upload failed");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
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

            <form
                onSubmit={handleSubmit}
                className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
            >
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-bold">Create Story</h2>
                    <button
                        type="button"
                        onClick={resetAndClose}
                        aria-label="Close modal"
                        className="rounded-full p-1 hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <label className="mb-4 flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-4 text-center hover:border-blue-500">
                    {previewUrl ? (
                        mediaType === "video" ? (
                            <video
                                src={previewUrl}
                                controls
                                className="max-h-48 w-full rounded-lg object-contain"
                            />
                        ) : (
                            <img
                                src={previewUrl}
                                alt="Story preview"
                                className="max-h-48 w-full rounded-lg object-contain"
                            />
                        )
                    ) : (
                        <div className="py-4 text-gray-500">
                            <ImagePlus className="mx-auto mb-1.5 h-7 w-7" />
                            <p className="text-sm font-medium">Choose photo or video</p>
                            <p className="text-xs text-gray-400">JPG, PNG, WEBP, or MP4</p>
                        </div>
                    )}

                    <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileChange}
                        className="hidden"
                    />
                </label>

                <textarea
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Add a caption..."
                    maxLength={200}
                    rows={2}
                    className="mb-4 w-full rounded-xl border p-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />

                <div className="mb-4 rounded-xl border border-gray-200 p-3">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-800">
                            <Music className="h-4 w-4 text-pink-600" />
                            Music
                        </span>

                        {selectedMusic && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedMusic(null);
                                    setStartTime(0);
                                }}
                                className="text-xs font-medium text-red-600 hover:underline"
                            >
                                Remove
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 rounded-lg border bg-gray-50 px-3 py-2 focus-within:ring-2 focus-within:ring-pink-500">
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
                        <div className="mt-2.5 space-y-2.5 rounded-lg border border-pink-200 bg-pink-50 px-3 py-2.5">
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
                                    htmlFor="start-sec-input"
                                    className="text-[11px] font-medium text-gray-700"
                                >
                                    Start second:
                                </label>
                                <input
                                    id="start-sec-input"
                                    type="number"
                                    min={0}
                                    max={25}
                                    value={startTime}
                                    onChange={(e) =>
                                        setStartTime(
                                            Math.min(25, Math.max(0, Number(e.target.value) || 0))
                                        )
                                    }
                                    className="w-20 rounded border bg-white px-2 py-1 text-right text-xs outline-none focus:ring-2 focus:ring-pink-500"
                                />
                            </div>
                        </div>
                    )}

                    {searchQuery.trim() && (
                        <div className="mt-2.5 max-h-44 space-y-1.5 overflow-y-auto">
                            {searching ? (
                                <p className="py-3 text-center text-xs text-gray-500">
                                    Searching songs...
                                </p>
                            ) : songs.length === 0 ? (
                                <p className="py-3 text-center text-xs text-gray-500">
                                    No songs found
                                </p>
                            ) : (
                                songs.map((track) => {
                                    const isSelected =
                                        selectedMusic?.audioUrl === track.audioUrl;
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

                <button
                    type="submit"
                    disabled={!file || submitting}
                    className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {submitting ? "Sharing..." : "Share Story"}
                </button>
            </form>
        </div>
    );
}