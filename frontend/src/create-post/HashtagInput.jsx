
import { useState } from "react";

const HashtagInput = ({ value = [], onChange }) => {
    const [tag, setTag] = useState("");

    const addTag = () => {
        const clean = tag.trim().replace(/^#/, "");

        if (clean && !value.includes(clean)) {
            onChange([...value, clean]);
        }

        setTag("");
    };

    return (
        <div className="space-y-2">
            <div className="flex gap-2">
                <input
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            addTag();
                        }
                    }}
                    placeholder="Enter hashtag"
                    className="flex-1 border rounded-lg p-2"
                />

                <button
                    type="button"
                    onClick={addTag}
                    className="bg-blue-500 text-white px-4 rounded-lg"
                >
                    Add
                </button>
            </div>

            <div className="flex flex-wrap gap-2">
                {value.map((item) => (
                    <button
                        type="button"
                        key={item}
                        onClick={() =>
                            onChange(value.filter((tag) => tag !== item))
                        }
                        className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full"
                    >
                        #{item} ×
                    </button>
                ))}
            </div>
        </div>
    );
};

export default HashtagInput;
