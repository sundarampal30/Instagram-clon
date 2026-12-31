const PostSettings = ({ value, onChange }) => {
    return (
        <div className="space-y-3">
            <label className="flex gap-2">
                <input
                    type="checkbox"
                    checked={value.allowComments}
                    onChange={(e) =>
                        onChange({
                            ...value,
                            allowComments: e.target.checked,
                        })
                    }
                />
                Allow comments
            </label>

            <label className="flex gap-2">
                <input
                    type="checkbox"
                    checked={value.hideLikeCount}
                    onChange={(e) =>
                        onChange({
                            ...value,
                            hideLikeCount: e.target.checked,
                        })
                    }
                />
                Hide like count
            </label>

            <textarea
                className="w-full border rounded-md p-2"
                placeholder="Add image alt text..."
                value={value.altText}
                onChange={(e) =>
                    onChange({ ...value, altText: e.target.value })
                }
            />
        </div>
    );
};

export default PostSettings;