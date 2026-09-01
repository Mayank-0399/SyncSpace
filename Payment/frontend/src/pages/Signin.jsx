import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BottomWarning } from "../components/BottomWarning";
import { Button } from "../components/Button";
import { Heading } from "../components/Heading";
import { InputBox } from "../components/InputBox";
import { SubHeading } from "../components/SubHeading";

const API_BASE_URL = "http://localhost:3000/api/v1";

export const Signin = () => {
    const navigate = useNavigate();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSignin() {
        try {
            setLoading(true);
            setError("");

            const response = await fetch(`${API_BASE_URL}/user/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.msg || "Signin failed");
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("firstname", username.split("@")[0] || "User");
            navigate("/dashboard");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex h-screen justify-center bg-slate-300">
            <div className="flex flex-col justify-center">
                <div className="h-max w-80 rounded-lg bg-white px-4 p-2 text-center shadow-sm">
                    <Heading label="Sign in" />
                    <SubHeading label="Enter your credentials to access your account" />

                    <InputBox
                        placeholder="harikrat@gmail.com"
                        label="Email"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                    <InputBox
                        placeholder="123456"
                        label="Password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    {error ? <div className="pt-3 text-sm text-red-600">{error}</div> : null}

                    <div className="pt-4">
                        <Button
                            label={loading ? "Signing in..." : "Sign in"}
                            onClick={handleSignin}
                            disabled={loading}
                        />
                    </div>

                    <BottomWarning
                        label="Don't have an account?"
                        buttonText="Sign up"
                        to="/signup"
                    />
                </div>
            </div>
        </div>
    );
};
