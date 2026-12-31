import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setAuthUser } from "@/redux/authSlice";

const API = "http://localhost:3000/api/v1/user";

function Login() {
    const [input, setInput] = useState({ email: "", password: "" });
    const [otp, setOtp] = useState("");
    const [mode, setMode] = useState("password"); // "password" | "otp"
    const [otpSent, setOtpSent] = useState(false);
    const [timer, setTimer] = useState(0);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Resend timer countdown
    useEffect(() => {
        if (timer <= 0) return;
        const id = setTimeout(() => setTimer((t) => t - 1), 1000);
        return () => clearTimeout(id);
    }, [timer]);

    const changeHandler = (e) => {
        setInput({ ...input, [e.target.name]: e.target.value });
    };

    const switchMode = () => {
        setMode(mode === "password" ? "otp" : "password");
        setOtpSent(false);
        setOtp("");
        setTimer(0);
    };

    const config = {
        headers: { "Content-Type": "application/json" },
        withCredentials: true,
    };

    // Password login
    const loginHandler = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            const res = await axios.post(`${API}/login`, input, config);
            if (res.data.success) {
                dispatch(setAuthUser(res.data.user));
                toast.success(res.data.message);
                navigate("/");
            }
        } catch (error) {
            console.log(error);
            toast.error(error.response?.data?.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    // OTP bhejna (send + resend dono ke liye)
    const sendOtpHandler = async (e) => {
        e?.preventDefault();
        if (!input.email) return toast.error("Please enter your email");
        try {
            setLoading(true);
            const res = await axios.post(
                `${API}/send-otp`,
                { email: input.email },
                config
            );
            if (res.data.success) {
                toast.success(res.data.message || "OTP sent to your email");
                setOtpSent(true);
                setTimer(30);
            }
        } catch (error) {
            console.log(error);
            toast.error(error.response?.data?.message || "Failed to send OTP");
        } finally {
            setLoading(false);
        }
    };

    // OTP verify karke login
    const verifyOtpHandler = async (e) => {
        e.preventDefault();
        if (otp.length !== 6) return toast.error("Enter the 6-digit OTP");
        try {
            setLoading(true);
            const res = await axios.post(
                `${API}/verify-otp`,
                { email: input.email, otp },
                config
            );
            if (res.data.success) {
                dispatch(setAuthUser(res.data.user));
                toast.success(res.data.message);
                navigate("/");
            }
        } catch (error) {
            console.log(error);
            toast.error(error.response?.data?.message || "OTP verification failed");
        } finally {
            setLoading(false);
        }
    };

    const onSubmit =
        mode === "password"
            ? loginHandler
            : otpSent
                ? verifyOtpHandler
                : sendOtpHandler;

    return (
        <div className="flex h-screen w-screen items-center justify-center">
            <form
                onSubmit={onSubmit}
                className="flex w-96 flex-col gap-4 rounded-lg border p-8 shadow-lg"
            >
                <div className="text-center">
                    <h1 className="text-2xl font-bold">LOGO</h1>
                    <p className="text-sm text-muted-foreground">
                        Login to see photos from your friends
                    </p>
                </div>

                <div className="flex flex-col gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        name="email"
                        value={input.email}
                        onChange={changeHandler}
                        disabled={mode === "otp" && otpSent}
                    />
                </div>

                {mode === "password" && (
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type="password"
                            name="password"
                            value={input.password}
                            onChange={changeHandler}
                        />
                    </div>
                )}

                {mode === "otp" && otpSent && (
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="otp">Enter OTP</Label>
                        <Input
                            id="otp"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="6-digit OTP"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        />
                        <div className="flex items-center justify-between text-sm">
                            <button
                                type="button"
                                className="text-blue-600 hover:underline"
                                onClick={() => {
                                    setOtpSent(false);
                                    setOtp("");
                                }}
                            >
                                Change email
                            </button>
                            {timer > 0 ? (
                                <span className="text-muted-foreground">
                                    Resend in {timer}s
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    className="text-blue-600 hover:underline"
                                    onClick={sendOtpHandler}
                                    disabled={loading}
                                >
                                    Resend OTP
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <Button type="submit" disabled={loading}>
                    {loading
                        ? "Please wait..."
                        : mode === "password"
                            ? "Login"
                            : otpSent
                                ? "Verify & Login"
                                : "Send OTP"}
                </Button>

                <button
                    type="button"
                    onClick={switchMode}
                    className="text-center text-sm text-blue-600 hover:underline"
                >
                    {mode === "password"
                        ? "Login with OTP instead"
                        : "Login with password instead"}
                </button>

                <span className="text-center text-sm">
                    Don't have an account?{" "}
                    <Link to="/signup" className="text-blue-600 hover:underline">
                        Signup
                    </Link>
                </span>
            </form>
        </div>
    );
}

export default Login;