import { useEffect, useRef, useState } from "react";
import { Music, Pause, Play, Search, X, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const CLIP_LEN = 15; // seconds jitna part select hoga (Instagram jaisa 15s)
const BARS = 56; // waveform ke bars

const fmt = (s) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, "0")}`;
};

// Song ke naam se fixed waveform banata hai (har baar same dikhega)
const makeBars = (seed = "", n = BARS) => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return Array.from({ length: n }, (_, i) => {
        h = (h * 1664525 + 1013904223) >>> 0;
        const base = 0.3 + (h % 1000) / 1000 * 0.7;
        const wave = 0.75 + 0.25 * Math.sin(i / 3);
        return Math.max(0.15, Math.min(1, base * wave));
    });
};

// ======================================
// MUSIC CHIP - Profile par music display
// ======================================

export function MusicChip({ track }) {
    const audioRef = useRef(null);
    const [playing, setPlaying] = useState(false);

    const t = typeof track === "string" ? { title: track } : track;
    const startTime = t?.startTime || 0;
    const endTime = t?.duration ? startTime + t.duration : null;

    useEffect(() => {
        const audio = audioRef.current;
        return () => audio?.pause();
    }, []);

    const toggle = async () => {
        const audio = audioRef.current;
        if (!audio) return;

        try {
            if (playing) {
                audio.pause();
            } else {
                audio.currentTime = startTime; // selected point se start
                await audio.play();
            }
        } catch (error) {
            console.log("Music Error:", error);
        }
    };

    // selected clip khatam hote hi wapas start par loop
    const handleTimeUpdate = () => {
        const audio = audioRef.current;
        if (audio && endTime && audio.currentTime >= endTime) {
            audio.currentTime = startTime;
        }
    };

    if (!t) return null;

    return (
        <span className="flex items-center gap-2 rounded-full border px-3 py-1 text-xs">
            {t.artwork ? (
                <img
                    src={t.artwork}
                    alt=""
                    className="h-5 w-5 rounded object-cover"
                />
            ) : (
                <Music className="h-3 w-3" />
            )}

            <span>
                {t.title}
                {t.artist ? ` - ${t.artist}` : ""}
            </span>

            {t.previewUrl && (
                <>
                    <button
                        type="button"
                        onClick={toggle}
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0095F6] text-white"
                    >
                        {playing ? (
                            <Pause className="h-3 w-3" />
                        ) : (
                            <Play className="h-3 w-3" />
                        )}
                    </button>

                    <audio
                        ref={audioRef}
                        src={t.previewUrl}
                        onPlay={() => setPlaying(true)}
                        onPause={() => setPlaying(false)}
                        onEnded={() => setPlaying(false)}
                        onTimeUpdate={handleTimeUpdate}
                    />
                </>
            )}
        </span>
    );
}

// ======================================
// MUSIC PICKER - Live Search + Clip Selector
// ======================================

export function MusicPicker({ value, onSelect }) {
    const audioRef = useRef(null);
    const trackRef = useRef(null);
    const draggingRef = useRef(false);
    const startRef = useRef(0);

    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [playingUrl, setPlayingUrl] = useState("");

    // CLIP EDITOR STATE
    const [editing, setEditing] = useState(null); // jis song ka clip choose ho raha hai
    const [duration, setDuration] = useState(30);
    const [start, setStart] = useState(0);
    const [progress, setProgress] = useState(0);
    const [editorPlaying, setEditorPlaying] = useState(false);

    const current =
        typeof value === "string" ? { title: value } : value;

    const clipLen = Math.min(CLIP_LEN, duration);
    const maxStart = Math.max(0, duration - clipLen);

    // Stop audio when component unmounts
    useEffect(() => {
        const audio = audioRef.current;
        return () => audio?.pause();
    }, []);

    // LIVE SEARCH WITH DEBOUNCE
    useEffect(() => {
        const q = query.trim();

        if (q.length < 2) {
            setResults([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                setLoading(true);

                const response = await fetch(
                    `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=10`,
                    { signal: controller.signal }
                );

                if (!response.ok) {
                    throw new Error("Music search failed");
                }

                const data = await response.json();

                setResults(
                    (data.results || [])
                        .filter((song) => song.previewUrl)
                        .map((song) => ({
                            title: song.trackName,
                            artist: song.artistName,
                            previewUrl: song.previewUrl,
                            artwork: song.artworkUrl100,
                        }))
                );
            } catch (error) {
                if (error.name !== "AbortError") {
                    console.log("Search Error:", error);
                    setResults([]);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 350);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    // Editor me play ho raha ho to selected clip ke andar hi loop karo
    // aur beech wala "point" smooth chalao
    useEffect(() => {
        if (!editing || !editorPlaying) return;

        let raf;
        const tick = () => {
            const audio = audioRef.current;
            if (audio) {
                const s = startRef.current;
                if (audio.currentTime >= s + clipLen || audio.currentTime < s - 0.3) {
                    audio.currentTime = s;
                }
                setProgress(Math.max(0, audio.currentTime - s));
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(raf);
    }, [editing, editorPlaying, clipLen]);

    // PLAY / PAUSE PREVIEW (search list me)
    const preview = async (url) => {
        const audio = audioRef.current;

        if (!audio) return;

        try {
            if (playingUrl === url) {
                audio.pause();
                setPlayingUrl("");
                return;
            }

            audio.pause();
            audio.src = url;

            await audio.play();

            setPlayingUrl(url);
        } catch (error) {
            console.log("Preview Error:", error);
        }
    };

    // "Chuno" dabate hi clip selector khulta hai
    const openEditor = async (song) => {
        const audio = audioRef.current;
        if (!audio) return;

        audio.pause();
        setPlayingUrl("");

        audio.src = song.previewUrl;
        startRef.current = 0;
        setStart(0);
        setProgress(0);
        setDuration(30);
        setEditing(song);

        try {
            audio.currentTime = 0;
            await audio.play();
        } catch (error) {
            console.log("Preview Error:", error);
        }
    };

    const toggleEditorPlay = async () => {
        const audio = audioRef.current;
        if (!audio) return;

        try {
            if (editorPlaying) {
                audio.pause();
            } else {
                audio.currentTime = startRef.current;
                await audio.play();
            }
        } catch (error) {
            console.log("Preview Error:", error);
        }
    };

    // Waveform par drag / tap karke start point badlo
    const updateStartFromPointer = (e) => {
        const track = trackRef.current;
        if (!track) return;

        const rect = track.getBoundingClientRect();
        const ratio = (e.clientX - rect.left) / rect.width;
        const raw = ratio * duration - clipLen / 2; // window pointer ke beech me rahe
        const next = Math.round(Math.min(maxStart, Math.max(0, raw)) * 10) / 10;

        startRef.current = next;
        setStart(next);
        setProgress(0);

        const audio = audioRef.current;
        if (audio && !audio.paused) {
            audio.currentTime = next;
        }
    };

    const onPointerDown = (e) => {
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateStartFromPointer(e);
    };

    const onPointerMove = (e) => {
        if (draggingRef.current) updateStartFromPointer(e);
    };

    const onPointerUp = () => {
        draggingRef.current = false;
    };

    const onKeyDown = (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();

        const delta = e.key === "ArrowLeft" ? -1 : 1;
        const next = Math.min(maxStart, Math.max(0, start + delta));

        startRef.current = next;
        setStart(next);
        setProgress(0);

        const audio = audioRef.current;
        if (audio && !audio.paused) audio.currentTime = next;
    };

    // CONFIRM: selected clip ke saath song save
    const confirmSong = () => {
        audioRef.current?.pause();

        onSelect({
            ...editing,
            startTime: start,
            duration: clipLen,
        });

        setEditing(null);
        setQuery("");
        setResults([]);
    };

    const cancelEditor = () => {
        audioRef.current?.pause();
        setEditing(null);
    };

    // REMOVE SELECTED MUSIC
    const removeSong = () => {
        audioRef.current?.pause();
        setPlayingUrl("");
        onSelect("");
    };

    const bars = editing ? makeBars(editing.title + editing.artist) : [];
    const windowLeft = (start / duration) * 100;
    const windowWidth = (clipLen / duration) * 100;
    const pointLeft = ((start + progress) / duration) * 100;

    return (
        <div className="flex flex-col gap-3">
            {/* SELECTED SONG */}

            {current?.title && !editing && (
                <div className="flex items-center justify-between rounded-lg border p-2 text-sm">
                    <div className="flex min-w-0 items-center gap-2">
                        {current.artwork && (
                            <img
                                src={current.artwork}
                                alt=""
                                className="h-9 w-9 rounded object-cover"
                            />
                        )}

                        <div className="min-w-0">
                            <p className="truncate font-medium">
                                {current.title}
                            </p>

                            <p className="truncate text-xs text-gray-500">
                                {current.artist || ""}
                                {current.duration
                                    ? ` · ${fmt(current.startTime || 0)} - ${fmt(
                                        (current.startTime || 0) + current.duration
                                    )}`
                                    : ""}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={removeSong}
                        className="ml-2 text-red-500"
                    >
                        Hatao
                    </button>
                </div>
            )}

            {/* ============ CLIP SELECTOR (Instagram style) ============ */}

            {editing && (
                <div className="flex flex-col gap-4 rounded-2xl border p-4">
                    {/* Song info + close */}
                    <div className="flex items-center gap-3">
                        {editing.artwork && (
                            <img
                                src={editing.artwork}
                                alt=""
                                className="h-12 w-12 rounded-lg object-cover"
                            />
                        )}

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                                {editing.title}
                            </p>
                            <p className="truncate text-xs text-gray-500">
                                {editing.artist}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={cancelEditor}
                            aria-label="Band karo"
                            className="flex h-8 w-8 items-center justify-center rounded-full border"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Waveform + draggable window */}
                    <div
                        ref={trackRef}
                        role="slider"
                        tabIndex={0}
                        aria-label="Gaane ka hissa chuno"
                        aria-valuemin={0}
                        aria-valuemax={Math.round(maxStart)}
                        aria-valuenow={Math.round(start)}
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={onPointerUp}
                        onKeyDown={onKeyDown}
                        className="relative h-24 w-full cursor-grab touch-none select-none overflow-hidden rounded-xl bg-gray-100 outline-none focus-visible:ring-2 focus-visible:ring-[#0095F6] active:cursor-grabbing"
                    >
                        {/* bars */}
                        <div className="absolute inset-0 flex items-center .gap-[2px] px-2">
                            {bars.map((h, i) => {
                                const barTime = ((i + 0.5) / BARS) * duration;
                                const inside =
                                    barTime >= start && barTime <= start + clipLen;

                                return (
                                    <span
                                        key={i}
                                        className={`flex-1 rounded-full ${inside ? "bg-[#0095F6]" : "bg-gray-300"
                                            }`}
                                        style={{ height: `${h * 80}%` }}
                                    />
                                );
                            })}
                        </div>

                        {/* selected window */}
                        <div
                            className="absolute inset-y-0 rounded-xl border-2 border-[#0095F6] bg-[#0095F6]/10"
                            style={{
                                left: `${windowLeft}%`,
                                width: `${windowWidth}%`,
                            }}
                        >
                            {/* grab handles */}
                            <span className="absolute left-1 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-[#0095F6]" />
                            <span className="absolute right-1 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-[#0095F6]" />
                        </div>

                        {/* beech ka point (playhead) */}
                        {editorPlaying && (
                            <span
                                className="absolute inset-y-0 w-0.5 bg-white shadow"
                                style={{ left: `${pointLeft}%` }}
                            >
                                <span className="absolute top-0 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-white shadow" />
                            </span>
                        )}
                    </div>

                    {/* time + play */}
                    <div className="flex items-center justify-between">
                        <button
                            type="button"
                            onClick={toggleEditorPlay}
                            aria-label={editorPlaying ? "Pause" : "Play"}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0095F6] text-white"
                        >
                            {editorPlaying ? (
                                <Pause className="h-4 w-4" />
                            ) : (
                                <Play className="h-4 w-4" />
                            )}
                        </button>

                        <p className="text-sm tabular-nums text-gray-600">
                            {fmt(start)} - {fmt(start + clipLen)}
                            <span className="ml-2 text-xs text-gray-400">
                                ({Math.round(clipLen)} sec)
                            </span>
                        </p>

                        <Button type="button" size="sm" onClick={confirmSong}>
                            <Check className="mr-1 h-4 w-4" />
                            Ho gaya
                        </Button>
                    </div>

                    <p className="text-xs text-gray-500">
                        Box ko left-right drag karo, jis hisse se gaana lagana hai.
                    </p>
                </div>
            )}

            {/* ============ SEARCH ============ */}

            {!editing && (
                <>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                        <Input
                            placeholder="Gaana ya artist search karo..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="pl-9"
                        />
                    </div>

                    {loading && (
                        <p className="text-xs text-gray-500">
                            Gaane search ho rahe hain...
                        </p>
                    )}

                    <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                        {results.map((song) => (
                            <div
                                key={song.previewUrl}
                                className="flex items-center gap-2 rounded-lg border p-2"
                            >
                                <img
                                    src={song.artwork}
                                    alt=""
                                    className="h-11 w-11 rounded-md object-cover"
                                />

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">
                                        {song.title}
                                    </p>

                                    <p className="truncate text-xs text-gray-500">
                                        {song.artist}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => preview(song.previewUrl)}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
                                >
                                    {playingUrl === song.previewUrl ? (
                                        <Pause className="h-4 w-4" />
                                    ) : (
                                        <Play className="h-4 w-4" />
                                    )}
                                </button>

                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => openEditor(song)}
                                >
                                    Chuno
                                </Button>
                            </div>
                        ))}

                        {!loading &&
                            query.trim().length >= 2 &&
                            results.length === 0 && (
                                <p className="py-4 text-center text-sm text-gray-500">
                                    Koi gaana nahi mila.
                                </p>
                            )}
                    </div>
                </>
            )}

            <audio
                ref={audioRef}
                onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (Number.isFinite(d) && d > 0) setDuration(d);
                }}
                onPlay={() => setEditorPlaying(true)}
                onPause={() => {
                    setPlayingUrl("");
                    setEditorPlaying(false);
                }}
                onEnded={() => {
                    setPlayingUrl("");
                    setEditorPlaying(false);
                }}
            />
        </div>
    );
}