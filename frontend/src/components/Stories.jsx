import React, { useState } from "react";
import { useStory } from "../context-post/StoryContext";
import { Plus, X } from "lucide-react";
import { useSelector } from "react-redux";

const API = import.meta.env.VITE_API_URL || "http://localhost:3000";

const resolveMediaUrl = (url, fallback = "https://placehold.co/100") => {
    if (!url) return fallback;
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
        return url;
    }
    return `${API}${url.startsWith("/") ? "" : "/"}${url}`;
};

const Stories = () => {
    const { stories, loading, createStory } = useStory();
    const { user } = useSelector((store) => store.auth);

    const [selectedStory, setSelectedStory] = useState(null);
    const [showUpload, setShowUpload] = useState(false);
    const [media, setMedia] = useState(null);
    const [caption, setCaption] = useState("");
    const [uploading, setUploading] = useState(false);

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!media) return;

        try {
            setUploading(true);
            const formData = new FormData();
            formData.append("media", media);
            formData.append("caption", caption.trim());

            await createStory(formData);

            setMedia(null);
            setCaption("");
            setShowUpload(false);
        } catch (error) {
            alert(error?.response?.data?.message || error?.message || "Story upload failed");
        } finally {
            setUploading(false);
        }
    };

    if (loading) {
        return <p className="text-center">Loading stories...</p>;
    }

    const storyList = Array.isArray(stories) ? stories : [];

    return (
        <div className="w-full max-w-2xl mx-auto mb-6">
            <div className="flex gap-5 overflow-x-auto p-4 bg-white rounded-xl shadow-sm">
                {/* YOUR PROFILE STORY */}
                <button
                    type="button"
                    onClick={() => setShowUpload(true)}
                    className="flex flex-col items-center min-w-16"
                >
                    <div className="relative w-16 h-16">
                        <img
                            src={resolveMediaUrl(user?.profilePicture)}
                            alt="Your profile"
                            className="w-16 h-16 rounded-full object-cover border-2 border-gray-300"
                        />
                        <span className="absolute bottom-0 right-0 bg-blue-600 text-white rounded-full p-1 border-2 border-white">
                            <Plus size={16} />
                        </span>
                    </div>

                    <span className="text-xs mt-2">Your Story</span>
                </button>

                {/* OTHER STORIES */}
                {storyList.map((story) => {
                    const author = story.user || story.author;
                    return (
                        <button
                            type="button"
                            key={story._id}
                            onClick={() => setSelectedStory(story)}
                            className="flex flex-col items-center min-w-16"
                        >
                            <div className="w-16 h-16 rounded-full p-[3px] bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600">
                                <img
                                    src={resolveMediaUrl(author?.profilePicture)}
                                    alt={author?.username || "User"}
                                    className="w-full h-full rounded-full object-cover border-2 border-white"
                                />
                            </div>

                            <span className="text-xs mt-2 truncate w-16">
                                {author?.username || "User"}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* UPLOAD MODAL */}
            {showUpload && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                    <form
                        onSubmit={handleUpload}
                        className="bg-white w-full max-w-md rounded-xl p-5 relative"
                    >
                        <button
                            type="button"
                            onClick={() => setShowUpload(false)}
                            className="absolute right-4 top-4"
                        >
                            <X />
                        </button>

                        <h2 className="text-xl font-bold mb-5">Create Story</h2>

                        <input
                            type="file"
                            accept="image/*,video/*"
                            onChange={(e) => setMedia(e.target.files?.[0] || null)}
                            className="w-full mb-4"
                            required
                        />

                        <textarea
                            value={caption}
                            onChange={(e) => setCaption(e.target.value)}
                            placeholder="Write a caption..."
                            maxLength={200}
                            className="w-full border rounded-lg p-3 mb-4"
                        />

                        <button
                            type="submit"
                            disabled={!media || uploading}
                            className="w-full bg-blue-600 text-white rounded-lg p-3 disabled:opacity-50"
                        >
                            {uploading ? "Uploading..." : "Share Story"}
                        </button>
                    </form>
                </div>
            )}

            {/* STORY VIEWER */}
            {selectedStory && (
                <div className="fixed inset-0 z-[60] bg-black flex items-center justify-center">
                    <button
                        type="button"
                        onClick={() => setSelectedStory(null)}
                        className="absolute top-5 right-5 text-white"
                    >
                        <X size={30} />
                    </button>

                    <div className="w-full max-w-md h-[85vh] relative flex items-center justify-center">
                        {selectedStory.mediaType === "video" ? (
                            <video
                                src={resolveMediaUrl(selectedStory.media || selectedStory.image, "")}
                                controls
                                autoPlay
                                className="max-h-full max-w-full rounded-xl"
                            />
                        ) : (
                            <img
                                src={resolveMediaUrl(selectedStory.media || selectedStory.image, "")}
                                alt="Story"
                                className="max-h-full max-w-full object-contain rounded-xl"
                            />
                        )}

                        <div className="absolute bottom-5 left-4 right-4 text-white">
                            <p className="font-semibold">
                                {(selectedStory.user || selectedStory.author)?.username}
                            </p>
                            <p>{selectedStory.caption}</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Stories;