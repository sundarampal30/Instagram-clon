
import { useState } from "react";

const AddLocation = ({ locations = [], value, onChange }) => {
    const [search, setSearch] = useState("");

    const filtered = locations.filter((item) =>
        item.name?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-2">
            <input
                value={value?.name || search}
                onChange={(e) => {
                    setSearch(e.target.value);
                    onChange(null);
                }}
                placeholder="Search location..."
                className="w-full border rounded-lg p-2"
            />

            {filtered.map((item, index) => (
                <button
                    type="button"
                    key={item.id || index}
                    onClick={() => {
                        onChange(item);
                        setSearch(item.name);
                    }}
                    className="block w-full text-left p-2 hover:bg-gray-100 rounded"
                >
                    📍 {item.name}
                </button>
            ))}

            {value && (
                <button
                    type="button"
                    onClick={() => {
                        onChange(null);
                        setSearch("");
                    }}
                    className="text-red-500 text-sm"
                >
                    Remove location
                </button>
            )}

            {locations.length === 0 && (
                <p className="text-xs text-gray-500">
                    Location API not connected yet.
                </p>
            )}
        </div>
    );
};

export default AddLocation;
