import { useCallback, useEffect } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { setStories } from "@/redux/storySlice";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/v1/story`;

const useGetStories = () => {
    const dispatch = useDispatch();

    const refetch = useCallback(async () => {
        try {
            const res = await axios.get(`${API}/all`, {
                withCredentials: true,
            });
            if (res.data?.success) {
                const list = res.data.groups ?? res.data.stories ?? [];
                dispatch(setStories(list));
            }
        } catch (error) {
            console.log(error);
        }
    }, [dispatch]);

    useEffect(() => {
        refetch();
    }, [refetch]);

    return { refetch };
};

export default useGetStories;