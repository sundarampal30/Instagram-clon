
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

function RightSidebar() {

    const navigate = useNavigate()

    // Get logged-in user safely
    const user = useSelector(store => store.auth?.user)

    const suggestedUsers = [
        {
            id: 1,
            username: "developer_one",
            name: "Developer One"
        },
        {
            id: 2,
            username: "react_master",
            name: "React Master"
        },
        {
            id: 3,
            username: "web_coder",
            name: "Web Coder"
        }
    ]

    return (
        <div className='w-[320px] shrink-0 px-6 py-8'>

            {/* Logged-in User */}
            <div className='flex items-center justify-between mb-6'>

                <div className='flex items-center gap-3'>

                    <img
                        src={user?.profilePicture || "https://via.placeholder.com/45"}
                        alt="Profile"
                        className='w-11 h-11 rounded-full object-cover'
                    />

                    <div>
                        <h2 className='font-semibold text-sm'>
                            {user?.username || "Your Username"}
                        </h2>

                        <p className='text-gray-500 text-xs'>
                            {user?.bio || "Welcome to Instagram"}
                        </p>
                    </div>

                </div>

                <button
                    className='text-blue-500 text-xs font-semibold'
                    onClick={() => {
                        if (user?._id) {
                            navigate(`/profile/${user._id}`)
                        }
                    }}
                >
                    Profile
                </button>

            </div>

            {/* Suggested Users */}
            <div className='flex justify-between items-center mb-4'>

                <h2 className='font-semibold text-sm text-gray-500'>
                    Suggested for you
                </h2>

                <button className='text-xs font-semibold'>
                    See All
                </button>

            </div>

            {/* User List */}
            <div className='flex flex-col gap-4'>

                {suggestedUsers.map((item) => (

                    <div
                        key={item.id}
                        className='flex items-center justify-between'
                    >

                        <div className='flex items-center gap-3'>

                            <img
                                src="https://via.placeholder.com/40"
                                alt="User"
                                className='w-10 h-10 rounded-full object-cover'
                            />

                            <div>
                                <h3 className='text-sm font-semibold'>
                                    {item.username}
                                </h3>

                                <p className='text-xs text-gray-500'>
                                    Suggested for you
                                </p>
                            </div>

                        </div>

                        <button className='text-blue-500 text-xs font-semibold'>
                            Follow
                        </button>

                    </div>

                ))}

            </div>

            {/* Footer */}
            <div className='mt-8 text-xs text-gray-400 leading-6'>
                About · Help · Press · API · Jobs · Privacy · Terms

                <p className='mt-4'>
                    © 2026 INSTAGRAM CLONE
                </p>
            </div>

        </div>
    )
}

export default RightSidebar
