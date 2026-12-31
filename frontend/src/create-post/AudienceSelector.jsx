
const AudienceSelector = ({ value, onChange }) => {
    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full border rounded-lg p-3"
        >
            <option value="public">Public</option>
            <option value="followers">Followers</option>
            <option value="private">Only me</option>
        </select>
    );
};

export default AudienceSelector;
