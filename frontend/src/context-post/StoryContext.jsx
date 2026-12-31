
import React, {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
} from "react";

import axios from "axios";
import { useSelector } from "react-redux";
import { useSocket } from "./SocketContext";

const StoryContext = createContext(null);

const API =
    import.meta.env.VITE_API_URL || "http://localhost:3000";

const STORY_API = `${API}/api/v1/story`;

export const StoryProvider = ({ children }) => {
    const { user } = useSelector((store) => store.auth);
    const { socket } = useSocket();

    const [stories, setStories] = useState([]);
    const [archivedStories, setArchivedStories] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // HELPER: ADD OR UPDATE STORY
    const upsertStory = useCallback((newStory) => {
        if (!newStory?._id) return;

        setStories((prev) => {
            const exists = prev.some(
                (story) => story._id === newStory._id
            );

            if (exists) {
                return prev.map((story) =>
                    story._id === newStory._id
                        ? { ...story, ...newStory }
                        : story
                );
            }

            return [newStory, ...prev];
        });
    }, []);

    // GET ALL ACTIVE STORIES
    const fetchStories = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const res = await axios.get(
                `${STORY_API}/all`,
                { withCredentials: true }
            );

            setStories(res.data.stories || []);

            return res.data;
        } catch (err) {
            const message =
                err.response?.data?.message ||
                "Unable to load stories";

            setError(message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    // CREATE STORY
    const createStory = async (formData) => {
        try {
            const res = await axios.post(
                `${STORY_API}/create`,
                formData,
                { withCredentials: true }
            );

            // Socket event and API response may arrive in either order.
            if (res.data.story) {
                upsertStory(res.data.story);
            }

            return res.data;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to create story"
            );
            throw err;
        }
    };

    // DELETE STORY
    const deleteStory = async (storyId) => {
        try {
            const res = await axios.delete(
                `${STORY_API}/${storyId}`,
                { withCredentials: true }
            );

            setStories((prev) =>
                prev.filter((story) => story._id !== storyId)
            );

            setArchivedStories((prev) =>
                prev.filter((story) => story._id !== storyId)
            );

            return res.data;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete story"
            );
            throw err;
        }
    };

    // ARCHIVE STORY
    const archiveStory = async (storyId) => {
        try {
            const res = await axios.put(
                `${STORY_API}/${storyId}/archive`,
                {},
                { withCredentials: true }
            );

            setStories((prev) =>
                prev.filter((story) => story._id !== storyId)
            );

            if (res.data.story) {
                setArchivedStories((prev) => [
                    res.data.story,
                    ...prev.filter(
                        (story) => story._id !== storyId
                    ),
                ]);
            }

            return res.data;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to archive story"
            );
            throw err;
        }
    };

    // UPDATE STORY
    const updateStory = async (storyId, data) => {
        try {
            const res = await axios.put(
                `${STORY_API}/${storyId}`,
                data,
                { withCredentials: true }
            );

            if (res.data.story) {
                upsertStory(res.data.story);
            }

            return res.data;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update story"
            );
            throw err;
        }
    };

    // VIEW STORY
    const viewStory = async (storyId) => {
        try {
            const res = await axios.post(
                `${STORY_API}/${storyId}/view`,
                {},
                { withCredentials: true }
            );

            return res.data;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to record story view"
            );
            throw err;
        }
    };

    // GET STORY VIEWERS
    const getStoryViewers = async (storyId) => {
        try {
            const res = await axios.get(
                `${STORY_API}/${storyId}/viewers`,
                { withCredentials: true }
            );

            return res.data;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load story viewers"
            );
            throw err;
        }
    };

    // GET MY ARCHIVE
    const fetchMyArchive = useCallback(async () => {
        try {
            const res = await axios.get(
                `${STORY_API}/archive`,
                { withCredentials: true }
            );

            setArchivedStories(res.data.stories || []);

            return res.data;
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load archive"
            );
            throw err;
        }
    }, []);

    // INITIAL STORY FETCH
    useEffect(() => {
        if (user?._id) {
            fetchStories();
        } else {
            setStories([]);
            setArchivedStories([]);
        }
    }, [user?._id, fetchStories]);

    // SOCKET.IO REAL-TIME EVENTS
    useEffect(() => {
        if (!socket) return;

        // NEW STORY
        const handleCreated = (newStory) => {
            upsertStory(newStory);
        };

        // DELETE STORY
        const handleDeleted = ({ storyId }) => {
            setStories((prev) =>
                prev.filter((story) => story._id !== storyId)
            );

            setArchivedStories((prev) =>
                prev.filter((story) => story._id !== storyId)
            );
        };

        // ARCHIVE STORY
        const handleArchived = ({ storyId }) => {
            setStories((prev) =>
                prev.filter((story) => story._id !== storyId)
            );
        };

        // UPDATE STORY
        const handleUpdated = (updatedStory) => {
            upsertStory(updatedStory);
        };

        // STORY VIEW COUNT
        const handleViewed = ({ storyId, views }) => {
            setStories((prev) =>
                prev.map((story) =>
                    story._id === storyId
                        ? {
                            ...story,
                            viewsCount: views,
                        }
                        : story
                )
            );
        };

        socket.on("story:created", handleCreated);
        socket.on("story:deleted", handleDeleted);
        socket.on("story:archived", handleArchived);
        socket.on("story:updated", handleUpdated);
        socket.on("story:viewed", handleViewed);

        return () => {
            socket.off("story:created", handleCreated);
            socket.off("story:deleted", handleDeleted);
            socket.off("story:archived", handleArchived);
            socket.off("story:updated", handleUpdated);
            socket.off("story:viewed", handleViewed);
        };
    }, [socket, upsertStory]);

    return (
        <StoryContext.Provider
            value={{
                stories,
                archivedStories,
                loading,
                error,

                fetchStories,
                createStory,
                deleteStory,
                archiveStory,
                updateStory,
                viewStory,
                getStoryViewers,
                fetchMyArchive,
            }}
        >
            {children}
        </StoryContext.Provider>
    );
};

// CUSTOM HOOK
export const useStory = () => {
    const context = useContext(StoryContext);

    if (!context) {
        throw new Error(
            "useStory must be used inside StoryProvider"
        );
    }

    return context;
};
