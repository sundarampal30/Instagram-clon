
const PollCreator = ({ value, onChange }) => {
    const updateOption = (index, text) => {
        const options = [...value.options];
        options[index] = text;
        onChange({ ...value, options });
    };

    return (
        <div className="space-y-2">
            <input
                value={value.question}
                onChange={(e) =>
                    onChange({ ...value, question: e.target.value })
                }
                placeholder="Ask a question..."
                className="w-full border rounded-lg p-2"
            />

            {value.options.map((option, index) => (
                <input
                    key={index}
                    value={option}
                    onChange={(e) => updateOption(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    className="w-full border rounded-lg p-2"
                />
            ))}

            {value.options.length < 4 && (
                <button
                    type="button"
                    onClick={() =>
                        onChange({
                            ...value,
                            options: [...value.options, ""],
                        })
                    }
                    className="text-blue-500 text-sm"
                >
                    + Add option
                </button>
            )}

            {value.options.length > 2 && (
                <button
                    type="button"
                    onClick={() =>
                        onChange({
                            ...value,
                            options: value.options.slice(0, -1),
                        })
                    }
                    className="text-red-500 text-sm"
                >
                    Remove last option
                </button>
            )}
        </div>
    );
};

export default PollCreator;
