import { useSelector } from "react-redux";

function Explore() {
    const { posts } = useSelector((store) => store.post);

    return (
        <div className="p-6">
            <h1 className="mb-4 text-xl font-bold">Explore</h1>
            {posts.length === 0 ? (
                <p className="text-gray-500">No posts to explore yet.</p>
            ) : (
                <div className="grid grid-cols-3 gap-1">
                    {posts.map((post) => (
                        <img
                            key={post._id}
                            src={post.image}
                            alt="post"
                            className="aspect-square w-full object-cover"
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default Explore;