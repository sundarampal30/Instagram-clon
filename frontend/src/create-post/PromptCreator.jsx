
const PromptCreator = ({ value, onChange }) => {
    return (
        <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Write a prompt..."
            className="w-full border rounded-lg p-3 min-h-20"
        />
    );
};

export default PromptCreator;
