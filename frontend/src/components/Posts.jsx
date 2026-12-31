import { useEffect, useState } from "react";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import Post from "./Post";
import { setPosts } from "@/redux/postSlice";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/v1/post/all`;

function Posts() {
    const dispatch = useDispatch();
    const posts = useSelector((store) => store.post?.posts || []);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchPosts = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await axios.get(API, { withCredentials: true });
            if (res.data?.success) {
                dispatch(setPosts(res.data.posts || []));
            }
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load posts");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPosts();
    }, []);

    return (
        <div className="mx-auto w-full max-w-xl px-2">
            <div className="flex items-center justify-end py-3">
                <button
                    type="button"
                    onClick={fetchPosts}
                    disabled={loading}
                    className="text-sm text-blue-500 hover:underline"
                >
                    Refresh
                </button>
            </div>

            {posts.map((post) => (
                <div key={post._id} className="mb-6">
                    <Post post={post} />
                </div>
            ))}

            {loading && posts.length === 0 && (
                <p className="py-6 text-center text-gray-500">Loading posts...</p>
            )}

            {error && (
                <div className="py-6 text-center">
                    <p className="mb-3 text-red-500">{error}</p>
                    <button
                        type="button"
                        onClick={fetchPosts}
                        className="rounded-lg bg-blue-500 px-5 py-2 text-white"
                    >
                        Retry
                    </button>
                </div>
            )}

            {!loading && !error && posts.length === 0 && (
                <p className="py-10 text-center text-gray-500">No posts available.</p>
            )}
        </div>
    );
}

export default Posts;