import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { setAuthUser } from "@/redux/authSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SETTINGS } from "@/lib/settingsData";

const API = "http://localhost:3000/api/v1/user";
const STORE_KEY = "ig_settings";

const loadStore = () => {
    try {
        return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    } catch {
        return {};
    }
};

function Toggle({ checked, onChange }) {
    return (
        <button
            type="button"
            onClick={() => onChange(!checked)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-[#0095F6]" : "bg-gray-300"}`}
        >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${checked ? ".left-[22px]" : "left-0.5"}`} />
        </button>
    );
}

function ListEditor({ listKey, placeholder, store, save }) {
    const [value, setValue] = useState("");
    const items = store[listKey] || [];

    const add = () => {
        const v = value.trim();
        if (!v || items.includes(v)) return;
        save(listKey, [...items, v]);
        setValue("");
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex gap-2">
                <Input
                    value={value}
                    placeholder={placeholder}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && add()}
                />
                <Button onClick={add}>Add</Button>
            </div>
            {items.length === 0 ? (
                <p className="text-sm text-gray-500">Abhi list khaali hai.</p>
            ) : (
                items.map((name) => (
                    <div key={name} className="flex items-center justify-between rounded-lg border p-2 text-sm">
                        <span>{name}</span>
                        <button
                            className="text-red-500 hover:underline"
                            onClick={() => save(listKey, items.filter((i) => i !== name))}
                        >
                            Remove
                        </button>
                    </div>
                ))
            )}
        </div>
    );
}

function BlockedList() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await axios.get(`${API}/blocked`, { withCredentials: true });
                if (res.data.success) setUsers(res.data.users);
            } catch (error) {
                toast.error("Could not load blocked users");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const unblock = async (id) => {
        try {
            const res = await axios.post(`${API}/block/${id}`, {}, { withCredentials: true });
            if (res.data.success) {
                toast.success(res.data.message);
                setUsers((prev) => prev.filter((u) => u._id !== id));
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Action failed");
        }
    };

    if (loading) return <p className="text-sm text-gray-500">Loading...</p>;
    if (users.length === 0) return <p className="text-sm text-gray-500">Aapne kisi ko block nahi kiya.</p>;

    return (
        <div className="flex flex-col gap-2">
            {users.map((u) => (
                <div key={u._id} className="flex items-center justify-between rounded-lg border p-2 text-sm">
                    <span>{u.username}</span>
                    <Button variant="secondary" className="h-8" onClick={() => unblock(u._id)}>
                        Unblock
                    </Button>
                </div>
            ))}
        </div>
    );
}

function PasswordForm() {
    const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            const res = await axios.post(`${API}/change-password`, pw, { withCredentials: true });
            if (res.data.success) {
                toast.success(res.data.message);
                setPw({ currentPassword: "", newPassword: "" });
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not change password");
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={submit} className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
                <Label htmlFor="cp">Current password</Label>
                <Input id="cp" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="np">New password</Label>
                <Input id="np" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            </div>
            <Button type="submit" disabled={loading} className="w-fit">
                {loading ? "Please wait..." : "Update password"}
            </Button>
        </form>
    );
}

function DeleteAccount({ onDeleted }) {
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const remove = async () => {
        try {
            setLoading(true);
            const res = await axios.delete(`${API}/delete-account`, {
                data: { password },
                withCredentials: true,
            });
            if (res.data.success) {
                toast.success(res.data.message);
                onDeleted();
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Could not delete account");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col gap-3">
            <p className="text-sm text-gray-600">Confirm karne ke liye password daalo. Ye wapas nahi hoga.</p>
            <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button variant="destructive" className="w-fit" disabled={loading || !password} onClick={remove}>
                {loading ? "Deleting..." : "Yes, delete my account"}
            </Button>
        </div>
    );
}

function Settings() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { user } = useSelector((store) => store.auth);

    const [store, setStore] = useState(loadStore);
    const [active, setActive] = useState(SETTINGS[0].items[0]);
    const [dark, setDark] = useState(document.documentElement.classList.contains("dark"));

    const save = (key, value) => {
        const next = { ...store, [key]: value };
        setStore(next);
        localStorage.setItem(STORE_KEY, JSON.stringify(next));
    };

    const getToggle = (t) => {
        if (t.key === "isPrivate") return user?.isPrivate ?? false;
        if (t.key === "notificationsEnabled") return user?.notificationsEnabled ?? true;
        if (t.special === "dark") return dark;
        return store[t.key] ?? t.def ?? false;
    };

    const setToggle = async (t, value) => {
        if (t.backend) {
            try {
                const res = await axios.post(`${API}/settings`, { [t.key]: value }, { withCredentials: true });
                if (res.data.success) {
                    dispatch(setAuthUser({ ...user, ...res.data.settings }));
                    toast.success("Settings updated");
                }
            } catch (error) {
                toast.error(error.response?.data?.message || "Update failed");
            }
            return;
        }
        if (t.special === "dark") {
            document.documentElement.classList.toggle("dark", value);
            localStorage.setItem("theme", value ? "dark" : "light");
            setDark(value);
            return;
        }
        save(t.key, value);
    };

    const logout = async () => {
        try {
            const res = await axios.get(`${API}/logout`, { withCredentials: true });
            if (res.data.success) {
                dispatch(setAuthUser(null));
                toast.success(res.data.message);
                navigate("/login");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Logout failed");
        }
    };

    const runAction = async (action) => {
        if (action === "saved") navigate(`/profile/${user?._id}`);
        if (action === "logout") logout();
        if (action === "add_profile") navigate("/signup");
        if (action === "invite") {
            await navigator.clipboard.writeText(`${window.location.origin}/signup`);
            toast.success("Invite link copy ho gaya");
        }
    };

    return (
        <div className="flex h-[calc(100vh-2rem)] gap-6 p-4">
            {/* Left menu */}
            <div className="w-80 shrink-0 overflow-y-auto rounded-lg border p-3">
                <h1 className="mb-3 px-2 text-xl font-bold">Settings</h1>
                {SETTINGS.map((section) => (
                    <div key={section.title} className="mb-4">
                        <p className="px-2 pb-1 text-xs font-semibold uppercase text-gray-500">{section.title}</p>
                        {section.items.map((item) => (
                            <div
                                key={item.id}
                                onClick={() => setActive(item)}
                                className={`flex cursor-pointer items-center justify-between rounded-lg p-2 text-sm hover:bg-gray-100 ${active.id === item.id ? "bg-gray-100 font-semibold" : ""}`}
                            >
                                <span>{item.label}</span>
                                <ChevronRight className="h-4 w-4 text-gray-400" />
                            </div>
                        ))}
                    </div>
                ))}
            </div>

            {/* Right panel */}
            <div className="flex-1 overflow-y-auto rounded-lg border p-6">
                <h2 className="mb-1 text-xl font-semibold">{active.label}</h2>
                <p className="mb-6 text-sm text-gray-600">{active.desc}</p>

                <div className="flex flex-col gap-5">
                    {active.toggles?.map((t) => (
                        <div key={t.key} className="flex items-center justify-between gap-4">
                            <span>{t.label}</span>
                            <Toggle checked={getToggle(t)} onChange={(v) => setToggle(t, v)} />
                        </div>
                    ))}

                    {active.selects?.map((s) => (
                        <div key={s.key} className="flex items-center justify-between gap-4">
                            <span>{s.label}</span>
                            <select
                                className="rounded-md border bg-transparent p-2 text-sm"
                                value={store[s.key] ?? s.options[0]}
                                onChange={(e) => save(s.key, e.target.value)}
                            >
                                {s.options.map((o) => (
                                    <option key={o} value={o}>{o}</option>
                                ))}
                            </select>
                        </div>
                    ))}

                    {active.list && (
                        <ListEditor
                            key={active.id}
                            listKey={active.list.key}
                            placeholder={active.list.placeholder}
                            store={store}
                            save={save}
                        />
                    )}

                    {active.special === "blocked" && <BlockedList key={active.id} />}
                    {active.special === "password" && <PasswordForm />}
                    {active.special === "delete" && (
                        <DeleteAccount
                            onDeleted={() => {
                                dispatch(setAuthUser(null));
                                navigate("/signup");
                            }}
                        />
                    )}

                    {active.action && (
                        <Button
                            className="w-fit"
                            variant={active.action === "logout" ? "secondary" : "default"}
                            onClick={() => runAction(active.action)}
                        >
                            {active.actionLabel}
                        </Button>
                    )}

                    {active.info && (
                        <p className="text-sm text-gray-500">Ye section abhi sirf jaankari ke liye hai.</p>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Settings;