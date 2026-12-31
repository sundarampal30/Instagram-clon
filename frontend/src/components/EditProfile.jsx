
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { setAuthUser } from "../redux/authSlice";

function EditProfile() {
    const dispatch = useDispatch();
    const { user } = useSelector((store) => store.auth);

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [showPersonalInfo, setShowPersonalInfo] = useState(false);

    // Selected image file
    const [profilePicture, setProfilePicture] = useState(null);

    // Profile preview URL
    const [preview, setPreview] = useState("");

    const [profile, setProfile] = useState({
        name: "",
        username: "",
        pronouns: "",
        bio: "",
        links: "",
        banner: "",
        gender: "",
        reorderGrid: false,
        aiGeneratedProfile: false,
        accountType: "personal",
        showVerifiedBadge: false,
        email: "",
        phoneNumber: "",
    });

    // Load existing user data
    useEffect(() => {
        if (user) {
            setProfile({
                name: user.name || "",
                username: user.username || "",
                pronouns: user.pronouns || "",
                bio: user.bio || "",
                links: user.links || "",
                banner: user.banner || "",
                gender: user.gender || "",
                reorderGrid: user.reorderGrid || false,
                aiGeneratedProfile: user.aiGeneratedProfile || false,
                accountType: user.accountType || "personal",
                showVerifiedBadge: user.showVerifiedBadge || false,
                email: user.email || "",
                phoneNumber: user.phoneNumber || "",
            });
        }
    }, [user]);

    // Input change
    const handleChange = (e) => {
        const { name, value, checked, type } = e.target;

        setProfile((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // Profile picture change
    const handlePictureChange = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setMessage("Please select a valid image.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setMessage("Image size must be less than 5MB.");
            return;
        }

        setProfilePicture(file);

        const imageURL = URL.createObjectURL(file);
        setPreview(imageURL);

        setMessage("");
    };

    // Save profile
    const handleSave = async (e) => {
        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");

            const formData = new FormData();

            Object.entries(profile).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    formData.append(key, value);
                }
            });

            if (profilePicture) {
                formData.append("profilePicture", profilePicture);
            }

            const response = await axios.post(
                "http://localhost:3000/api/v1/user/profile/edit",
                formData,
                {
                    withCredentials: true,
                }
            );

            if (response.data.success) {
                setMessage("Profile updated successfully!");

                // Update Redux user data
                if (response.data.user) {
                    dispatch(setAuthUser(response.data.user));
                }

                // Clear selected file after successful save
                setProfilePicture(null);
                setPreview("");
            }

        } catch (error) {
            console.error("Profile update error:", error);

            setMessage(
                error.response?.data?.message ||
                "Profile update failed!"
            );
        } finally {
            setLoading(false);
        }
    };

    const inputClass =
        "w-full border border-gray-300 rounded-lg px-4 py-3 mt-2 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition";

    const sectionClass = "mb-6";

    const toggleClass = "w-5 h-5 accent-blue-600 cursor-pointer";

    return (
        <div className="min-h-screen bg-gray-50 py-8 px-4">

            <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-xl shadow-sm p-6 md:p-8">

                <h2 className="text-2xl font-bold text-gray-900 mb-7">
                    Edit Profile
                </h2>

                <form onSubmit={handleSave}>

                    {/* Profile Picture */}
                    <div className="flex items-center gap-5 bg-gray-50 p-4 rounded-xl mb-8">

                        <img
                            src={
                                preview ||
                                user?.profilePicture ||
                                "/default-avatar.png"
                            }
                            alt="Profile"
                            className="w-20 h-20 rounded-full object-cover border"
                        />

                        <div>
                            <h3 className="font-semibold text-gray-900">
                                {profile.username || "Your Username"}
                            </h3>

                            <label className="text-blue-600 font-semibold text-sm cursor-pointer hover:text-blue-800">
                                Change Profile Photo

                                <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    onChange={handlePictureChange}
                                />
                            </label>
                        </div>
                    </div>

                    {/* Name */}
                    <div className={sectionClass}>
                        <label className="font-semibold text-gray-800">
                            Name
                        </label>

                        <input
                            className={inputClass}
                            name="name"
                            value={profile.name}
                            onChange={handleChange}
                            placeholder="Enter your name"
                        />
                    </div>

                    {/* Username */}
                    <div className={sectionClass}>
                        <label className="font-semibold text-gray-800">
                            Username
                        </label>

                        <input
                            className={inputClass}
                            name="username"
                            value={profile.username}
                            onChange={handleChange}
                            placeholder="Enter username"
                        />
                    </div>

                    {/* Pronouns */}
                    <div className={sectionClass}>
                        <label className="font-semibold text-gray-800">
                            Pronouns
                        </label>

                        <select
                            className={inputClass}
                            name="pronouns"
                            value={profile.pronouns}
                            onChange={handleChange}
                        >
                            <option value="">Select Pronouns</option>
                            <option value="He/Him">He/Him</option>
                            <option value="She/Her">She/Her</option>
                            <option value="They/Them">They/Them</option>
                            <option value="Prefer not to say">
                                Prefer not to say
                            </option>
                        </select>
                    </div>

                    {/* Bio */}
                    <div className={sectionClass}>
                        <label className="font-semibold text-gray-800">
                            Bio
                        </label>

                        <textarea
                            className={`${inputClass} min-h-28 resize-y`}
                            name="bio"
                            value={profile.bio}
                            onChange={handleChange}
                            maxLength={150}
                            placeholder="Write something about yourself..."
                        />

                        <p className="text-right text-xs text-gray-500 mt-1">
                            {profile.bio.length}/150
                        </p>
                    </div>

                    {/* Links */}
                    <div className={sectionClass}>
                        <label className="font-semibold text-gray-800">
                            Links
                        </label>

                        <input
                            className={inputClass}
                            name="links"
                            value={profile.links}
                            onChange={handleChange}
                            placeholder="https://yourwebsite.com"
                        />
                    </div>

                    {/* Banner */}
                    <div className={sectionClass}>
                        <label className="font-semibold text-gray-800">
                            Banner
                        </label>

                        <input
                            className={inputClass}
                            name="banner"
                            value={profile.banner}
                            onChange={handleChange}
                            placeholder="Enter banner image URL"
                        />
                    </div>

                    {/* Gender */}
                    <div className={sectionClass}>
                        <label className="font-semibold text-gray-800">
                            Gender
                        </label>

                        <select
                            className={inputClass}
                            name="gender"
                            value={profile.gender}
                            onChange={handleChange}
                        >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                            <option value="Prefer not to say">
                                Prefer not to say
                            </option>
                        </select>
                    </div>

                    <hr className="my-7" />

                    {/* Reorder Grid */}
                    <div className="flex justify-between items-center gap-4 py-4 border-b">
                        <div>
                            <h3 className="font-semibold text-gray-900">
                                Reorder Grid
                            </h3>
                            <p className="text-sm text-gray-500">
                                Enable post grid rearrangement.
                            </p>
                        </div>

                        <input
                            type="checkbox"
                            className={toggleClass}
                            name="reorderGrid"
                            checked={profile.reorderGrid}
                            onChange={handleChange}
                        />
                    </div>

                    {/* AI Profile */}
                    <div className="flex justify-between items-center gap-4 py-4 border-b">
                        <div>
                            <h3 className="font-semibold text-gray-900">
                                AI-generated Profile
                            </h3>
                            <p className="text-sm text-gray-500">
                                Enable or disable AI profile setting.
                            </p>
                        </div>

                        <input
                            type="checkbox"
                            className={toggleClass}
                            name="aiGeneratedProfile"
                            checked={profile.aiGeneratedProfile}
                            onChange={handleChange}
                        />
                    </div>

                    {/* Account Type */}
                    <div className="py-5 border-b">
                        <h3 className="font-semibold text-gray-900">
                            Switch to Professional Account
                        </h3>

                        <p className="text-sm text-gray-500 my-2">
                            Current account: {profile.accountType}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setProfile((prev) => ({
                                    ...prev,
                                    accountType:
                                        prev.accountType === "personal"
                                            ? "professional"
                                            : "personal",
                                }))
                            }
                            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-semibold"
                        >
                            Switch Account
                        </button>
                    </div>

                    {/* Personal Information */}
                    <div className="py-5 border-b">
                        <button
                            type="button"
                            onClick={() =>
                                setShowPersonalInfo(!showPersonalInfo)
                            }
                            className="w-full flex justify-between items-center font-semibold text-gray-900"
                        >
                            Personal Information Settings
                            <span>
                                {showPersonalInfo ? "−" : "+"}
                            </span>
                        </button>

                        {showPersonalInfo && (
                            <div className="mt-5 space-y-5">
                                <div>
                                    <label className="font-medium">
                                        Email
                                    </label>
                                    <input
                                        className={inputClass}
                                        type="email"
                                        name="email"
                                        value={profile.email}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div>
                                    <label className="font-medium">
                                        Phone Number
                                    </label>
                                    <input
                                        className={inputClass}
                                        type="tel"
                                        name="phoneNumber"
                                        value={profile.phoneNumber}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Verified Badge */}
                    <div className="flex justify-between items-center gap-4 py-5 border-b">
                        <div>
                            <h3 className="font-semibold text-gray-900">
                                Show that your profile is verified
                            </h3>
                            <p className="text-sm text-gray-500">
                                Display your verified badge when eligible.
                            </p>
                        </div>

                        <input
                            type="checkbox"
                            className={toggleClass}
                            name="showVerifiedBadge"
                            checked={profile.showVerifiedBadge}
                            onChange={handleChange}
                            disabled={!user?.isVerified}
                        />
                    </div>

                    {/* Save Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-8 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 rounded-lg transition"
                    >
                        {loading ? "Saving..." : "Save Changes"}
                    </button>

                    {message && (
                        <p className="text-center text-sm mt-4 text-green-600">
                            {message}
                        </p>
                    )}

                </form>
            </div>
        </div>
    );
}

export default EditProfile;
