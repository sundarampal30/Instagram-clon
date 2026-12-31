import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

function SearchDialog({ open, setOpen }) {
    const [query, setQuery] = useState("");
    const [users, setUsers] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        if (!query.trim()) {
            setUsers([]);
            return;
        }
        const timer = setTimeout(async () => {
            try {
                const res = await axios.get("http://localhost:3000/api/v1/user/search", {
                    params: { q: query },
                    withCredentials: true,
                });
                if (res.data.success) setUsers(res.data.users);
            } catch (error) {
                console.log(error);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [query]);

    const openProfile = (id) => {
        setOpen(false);
        setQuery("");
        navigate(`/profile/${id}`);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Search</DialogTitle>
                </DialogHeader>
                <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search username..."
                />
                <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                    {users.map((u) => (
                        <div
                            key={u._id}
                            onClick={() => openProfile(u._id)}
                            className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-gray-100"
                        >
                            <Avatar>
                                <AvatarImage src={u.profilePicture} />
                                <AvatarFallback>{u.username?.[0]?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm font-semibold">{u.username}</span>
                        </div>
                    ))}
                    {query.trim() && users.length === 0 && (
                        <p className="text-center text-sm text-gray-500">No users found</p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default SearchDialog;