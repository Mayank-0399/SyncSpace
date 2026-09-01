import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BottomWarning } from "../components/BottomWarning";
import { Button } from "../components/Button";
import { Heading } from "../components/Heading";
import { InputBox } from "../components/InputBox";
import { SubHeading } from "../components/SubHeading";

const API_BASE_URL = "http://localhost:3000/api/v1";

export const Signup = () => {
    const navigate = useNavigate();
    const [firstname, setFirstname] = useState("");
    const [lastname, setLastname] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSignup() {
        try {
            setLoading(true);
            setError("");

            const signupResponse = await fetch(`${API_BASE_URL}/user/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password, firstname, lastname }),
            });
            const signupData = await signupResponse.json();

            if (!signupResponse.ok) {
                throw new Error(signupData.msg || "Signup failed");
            }

            localStorage.setItem("token", signupData.token);
            localStorage.setItem("firstname", firstname);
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
                    <Heading label="Sign up" />
                    <SubHeading label="Enter your information to create an account" />

                    <InputBox
                        placeholder="John"
                        label="First Name"
                        value={firstname}
                        onChange={(e) => setFirstname(e.target.value)}
                    />
                    <InputBox
                        placeholder="Doe"
                        label="Last Name"
                        value={lastname}
                        onChange={(e) => setLastname(e.target.value)}
                    />
                    <InputBox
                        placeholder="jkarz@gmail.com"
                        label="Email"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                    <InputBox
                        placeholder="Minimum 8 characters"
                        label="Password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    {error ? <div className="pt-3 text-sm text-red-600">{error}</div> : null}

                    <div className="pt-4">
                        <Button
                            label={loading ? "Signing up..." : "Sign up"}
                            onClick={handleSignup}
                            disabled={loading}
                        />
                    </div>

                    <BottomWarning
                        label="Already have an account?"
                        buttonText="Sign in"
                        to="/signin"
                    />
                </div>
            </div>
        </div>
    );
};
