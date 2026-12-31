
import React from "react";
import { useNavigate } from "react-router-dom";
import { Image, Film, Radio, ArrowLeft } from "lucide-react";

export default function Create() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-black text-white p-6">

            <button onClick={() => navigate("/")}>
                <ArrowLeft />
            </button>

            <h1 className="text-3xl font-bold text-center mt-10">
                Create New
            </h1>

            <div className="max-w-lg mx-auto mt-12 space-y-5">

                <button
                    onClick={() => navigate("/create/post")}
                    className="w-full p-6 rounded-xl bg-gray-900 flex items-center gap-5 hover:bg-gray-800"
                >
                    <Image size={35} />
                    <div className="text-left">
                        <h2 className="text-xl font-bold">Post</h2>
                        <p className="text-gray-400">Share photos</p>
                    </div>
                </button>

                <button
                    onClick={() => navigate("/create/reel")}
                    className="w-full p-6 rounded-xl bg-gray-900 flex items-center gap-5 hover:bg-gray-800"
                >
                    <Film size={35} />
                    <div className="text-left">
                        <h2 className="text-xl font-bold">Reel</h2>
                        <p className="text-gray-400">Share videos</p>
                    </div>
                </button>

                <button
                    onClick={() => navigate("/create/live")}
                    className="w-full p-6 rounded-xl bg-gray-900 flex items-center gap-5 hover:bg-gray-800"
                >
                    <Radio size={35} />
                    <div className="text-left">
                        <h2 className="text-xl font-bold">Live</h2>
                        <p className="text-gray-400">Go live</p>
                    </div>
                </button>

            </div>
        </div>
    );
}
