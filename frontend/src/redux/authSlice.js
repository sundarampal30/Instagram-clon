
import { createSlice } from "@reduxjs/toolkit";

const getUserFromStorage = () => {
    try {
        const user = localStorage.getItem("authUser");
        return user ? JSON.parse(user) : null;
    } catch (error) {
        console.error("Error loading user:", error);
        return null;
    }
};

const authSlice = createSlice({
    name: "auth",

    initialState: {
        user: getUserFromStorage(),
        userProfile: null,
        suggestedUsers: [],
        selectedUser: null,
    },

    reducers: {
        setAuthUser: (state, action) => {
            state.user = action.payload;

            if (action.payload) {
                localStorage.setItem(
                    "authUser",
                    JSON.stringify(action.payload)
                );
            } else {
                localStorage.removeItem("authUser");
            }
        },

        setUserProfile: (state, action) => {
            state.userProfile = action.payload;
        },

        setSuggestedUsers: (state, action) => {
            state.suggestedUsers = action.payload;
        },

        setSelectedUser: (state, action) => {
            state.selectedUser = action.payload;
        },
    },
});

export const {
    setAuthUser,
    setUserProfile,
    setSuggestedUsers,
    setSelectedUser,
} = authSlice.actions;

export default authSlice.reducer;
