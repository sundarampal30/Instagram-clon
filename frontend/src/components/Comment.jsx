
import React, { useState } from "react";
import {
    X, Send, Heart, MessageCircle, MoreHorizontal,
    Pencil, Trash2, Smile, ChevronDown, ChevronUp
} from "lucide-react";

const Comment = ({
    open,
    setOpen,
    comments = [],
    currentUser,
    onAddComment,
    onEditComment,
    onDeleteComment,
    onLikeComment,
    onAddReply,
    onEditReply,
    onDeleteReply,
    onLoadMore,
    hasMore = false
}) => {
    const [text, setText] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [editText, setEditText] = useState("");
    const [replyId, setReplyId] = useState(null);
    const [replyText, setReplyText] = useState("");
    const [showReplies, setShowReplies] = useState({});
    const [menuId, setMenuId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [emojiOpen, setEmojiOpen] = useState(false);

    const emojis = ["😀", "😂", "❤️", "😍", "🔥", "👏", "🥰", "👍"];

    if (!open) return null;

    const isOwner = (userId) =>
        String(userId?._id || userId) ===
        String(currentUser?._id);

    const addComment = async (e) => {
        e.preventDefault();

        if (!text.trim()) return;

        try {
            setLoading(true);
            await onAddComment?.(text.trim());
            setText("");
        } finally {
            setLoading(false);
        }
    };

    const editComment = async (id) => {
        if (!editText.trim()) return;

        await onEditComment?.(id, editText.trim());
        setEditingId(null);
        setEditText("");
    };

    const deleteComment = async (id) => {
        if (!window.confirm("Delete this comment?")) return;

        await onDeleteComment?.(id);
        setMenuId(null);
    };

    const likeComment = async (id) => {
        await onLikeComment?.(id);
    };

    const addReply = async (id) => {
        if (!replyText.trim()) return;

        await onAddReply?.(id, replyText.trim());
        setReplyText("");
        setReplyId(null);
        setShowReplies(prev => ({ ...prev, [id]: true }));
    };

    const insertEmoji = (emoji) => {
        setText(prev => prev + emoji);
        setEmojiOpen(false);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3"
            onClick={() => setOpen(false)}
        >
            <div
                className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b p-4">
                    <h2 className="text-lg font-semibold">
                        Comments ({comments.length})
                    </h2>

                    <button onClick={() => setOpen(false)}>
                        <X size={23} />
                    </button>
                </div>

                {/* Comments */}
                <div className=".h-[420px] overflow-y-auto p-4">

                    {comments.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center">
                            <MessageCircle size={45} />
                            <h3 className="mt-3 font-semibold">
                                No comments yet
                            </h3>
                            <p className="text-sm text-gray-500">
                                Be the first to comment!
                            </p>
                        </div>
                    ) : (
                        comments.map(comment => {
                            const id = comment._id;

                            return (
                                <div key={id} className="mb-5">
                                    <div className="flex gap-3">

                                        <img
                                            src={
                                                comment.author?.profilePicture ||
                                                comment.user?.profilePicture ||
                                                "https://placehold.co/40"
                                            }
                                            alt="profile"
                                            className="h-10 w-10 rounded-full object-cover"
                                        />

                                        <div className="min-w-0 flex-1">

                                            <div className="flex justify-between">
                                                <p className="text-sm font-semibold">
                                                    {comment.author?.username ||
                                                        comment.user?.username ||
                                                        "User"}
                                                </p>

                                                <div className="relative">
                                                    <button
                                                        onClick={() =>
                                                            setMenuId(
                                                                menuId === id ? null : id
                                                            )
                                                        }
                                                    >
                                                        <MoreHorizontal size={20} />
                                                    </button>

                                                    {menuId === id && (
                                                        <div className="absolute right-0 z-10 w-36 rounded-lg border bg-white shadow-lg">
                                                            {isOwner(comment.author || comment.user) && (
                                                                <>
                                                                    <button
                                                                        className="flex w-full gap-2 p-3 text-sm hover:bg-gray-100"
                                                                        onClick={() => {
                                                                            setEditingId(id);
                                                                            setEditText(comment.text || "");
                                                                            setMenuId(null);
                                                                        }}
                                                                    >
                                                                        <Pencil size={15} />
                                                                        Edit
                                                                    </button>

                                                                    <button
                                                                        className="flex w-full gap-2 p-3 text-sm text-red-500 hover:bg-gray-100"
                                                                        onClick={() => deleteComment(id)}
                                                                    >
                                                                        <Trash2 size={15} />
                                                                        Delete
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Edit Comment */}
                                            {editingId === id ? (
                                                <div className="mt-2 flex gap-2">
                                                    <input
                                                        value={editText}
                                                        onChange={e => setEditText(e.target.value)}
                                                        className="min-w-0 flex-1 rounded-lg border p-2 text-sm"
                                                    />

                                                    <button
                                                        onClick={() => editComment(id)}
                                                        className="text-sm font-semibold text-blue-500"
                                                    >
                                                        Save
                                                    </button>

                                                    <button
                                                        onClick={() => setEditingId(null)}
                                                        className="text-sm text-gray-500"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            ) : (
                                                <p className="mt-1 .break-words text-sm">
                                                    {comment.text}
                                                </p>
                                            )}

                                            {/* Actions */}
                                            <div className="mt-2 flex items-center gap-5 text-xs text-gray-500">

                                                <button
                                                    onClick={() => likeComment(id)}
                                                    className="flex items-center gap-1"
                                                >
                                                    <Heart
                                                        size={15}
                                                        className={
                                                            comment.likes?.some(
                                                                like => isOwner(like)
                                                            )
                                                                ? "fill-red-500 text-red-500"
                                                                : ""
                                                        }
                                                    />
                                                    {comment.likes?.length || 0}
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        setReplyId(id);
                                                        setReplyText("");
                                                    }}
                                                >
                                                    Reply
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        setShowReplies(prev => ({
                                                            ...prev,
                                                            [id]: !prev[id]
                                                        }))
                                                    }
                                                >
                                                    {showReplies[id] ? (
                                                        <ChevronUp size={15} />
                                                    ) : (
                                                        <ChevronDown size={15} />
                                                    )}
                                                    {comment.replies?.length || 0} replies
                                                </button>
                                            </div>

                                            {/* Reply Input */}
                                            {replyId === id && (
                                                <div className="mt-3 flex gap-2">
                                                    <input
                                                        value={replyText}
                                                        onChange={e => setReplyText(e.target.value)}
                                                        placeholder="Write a reply..."
                                                        className="min-w-0 flex-1 rounded-full border px-3 py-2 text-sm"
                                                    />

                                                    <button
                                                        onClick={() => addReply(id)}
                                                        className="text-blue-500"
                                                    >
                                                        <Send size={18} />
                                                    </button>
                                                </div>
                                            )}

                                            {/* Replies */}
                                            {showReplies[id] &&
                                                comment.replies?.map(reply => (
                                                    <div
                                                        key={reply._id}
                                                        className="ml-4 mt-3 flex gap-2 border-l-2 pl-3"
                                                    >
                                                        <img
                                                            src={
                                                                reply.author?.profilePicture ||
                                                                "https://placehold.co/32"
                                                            }
                                                            alt="profile"
                                                            className="h-7 w-7 rounded-full"
                                                        />

                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-xs font-semibold">
                                                                {reply.author?.username || "User"}
                                                            </p>
                                                            <p className=".break-words text-sm">
                                                                {reply.text}
                                                            </p>

                                                            {isOwner(reply.author) && (
                                                                <div className="mt-1 flex gap-3 text-xs">
                                                                    <button
                                                                        onClick={() =>
                                                                            onEditReply?.(id, reply._id)
                                                                        }
                                                                    >
                                                                        Edit
                                                                    </button>
                                                                    <button
                                                                        onClick={() =>
                                                                            onDeleteReply?.(id, reply._id)
                                                                        }
                                                                        className="text-red-500"
                                                                    >
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))
                                            }
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}

                    {hasMore && (
                        <button
                            onClick={onLoadMore}
                            className="w-full py-3 text-sm font-semibold text-blue-500"
                        >
                            Load more comments
                        </button>
                    )}
                </div>

                {/* Emoji Picker */}
                {emojiOpen && (
                    <div className="flex gap-3 border-t px-4 py-3">
                        {emojis.map(emoji => (
                            <button
                                key={emoji}
                                onClick={() => insertEmoji(emoji)}
                                className="text-xl"
                            >
                                {emoji}
                            </button>
                        ))}
                    </div>
                )}

                {/* Add Comment */}
                <form
                    onSubmit={addComment}
                    className="flex items-center gap-3 border-t p-3"
                >
                    <button
                        type="button"
                        onClick={() => setEmojiOpen(!emojiOpen)}
                    >
                        <Smile size={23} />
                    </button>

                    <input
                        value={text}
                        onChange={e => setText(e.target.value)}
                        placeholder="Add a comment..."
                        className="min-w-0 flex-1 outline-none"
                    />

                    <button
                        type="submit"
                        disabled={!text.trim() || loading}
                        className="font-semibold text-blue-500 disabled:opacity-40"
                    >
                        {loading ? "Posting..." : "Post"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Comment;
