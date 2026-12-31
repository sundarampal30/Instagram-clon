
import { useState } from "react";

const TagPeople = ({ users = [], selectedUsers = [], onChange }) => {
    const [search, setSearch] = useState("");

    const filteredUsers = users.filter((user) =>
        user.username?.toLowerCase().includes(search.toLowerCase())
    );

    const toggleUser = (user) => {
        const exists = selectedUsers.some((u) => u._id === user._id);

        onChange(
            exists
                ? selectedUsers.filter((u) => u._id !== user._id)
                : [...selectedUsers, user]
        );
    };

    return (
        <div className="space-y-3">
            <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search people..."
                className="w-full border rounded-lg p-2"
            />

            {filteredUsers.map((user) => (
                <label key={user._id} className="flex gap-2 items-center">
                    <input
                        type="checkbox"
                        checked={selectedUsers.some((u) => u._id === user._id)}
                        onChange={() => toggleUser(user)}
                    />
                    {user.username}
                </label>
            ))}

            {users.length === 0 && (
                <p className="text-sm text-gray-500">
                    No users available. Connect users API.
                </p>
            )}
        </div>
    );
};

export default TagPeople;
