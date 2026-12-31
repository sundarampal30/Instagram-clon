
const AddCollaborators = ({
    users = [],
    collaborators = [],
    onChange,
}) => {
    const toggle = (user) => {
        const exists = collaborators.some((u) => u._id === user._id);

        onChange(
            exists
                ? collaborators.filter((u) => u._id !== user._id)
                : [...collaborators, user]
        );
    };

    return (
        <div className="space-y-2">
            {users.map((user) => (
                <label key={user._id} className="flex gap-2 items-center">
                    <input
                        type="checkbox"
                        checked={collaborators.some((u) => u._id === user._id)}
                        onChange={() => toggle(user)}
                    />
                    {user.username}
                </label>
            ))}

            {users.length === 0 && (
                <p className="text-sm text-gray-500">
                    No collaborators available.
                </p>
            )}
        </div>
    );
};

export default AddCollaborators;
