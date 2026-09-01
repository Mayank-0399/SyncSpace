import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../components/Button";
import { InputBox } from "../components/InputBox";

const API_BASE_URL = "http://localhost:3000/api/v1";

export function SendMoney() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const id = searchParams.get("id");
    const name = searchParams.get("name") || "User";
    const [amount, setAmount] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    async function handleTransfer() {
        const token = localStorage.getItem("token");

        if (!token) {
            navigate("/signin");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setMessage("");

            const response = await fetch(`${API_BASE_URL}/account/transfer`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    to: id,
                    amount: Number(amount),
                }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Transfer failed");
            }

            setMessage(data.message || "Transfer successful");
            setTimeout(() => navigate("/dashboard"), 800);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-300 p-4">
            <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-sm">
                <div className="pb-8 text-center text-3xl font-bold">Send Money</div>

                <div className="flex items-center gap-3 pb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500 text-xl font-semibold text-white">
                        {name[0]?.toUpperCase()}
                    </div>
                    <div className="text-xl font-semibold">{name}</div>
                </div>

                <InputBox
                    label="Amount (in Rs)"
                    placeholder="Enter amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                />

                {error ? <div className="pt-3 text-sm text-red-600">{error}</div> : null}
                {message ? <div className="pt-3 text-sm text-green-700">{message}</div> : null}

                <div className="pt-4">
                    <Button
                        label={loading ? "Sending..." : "Initiate Transfer"}
                        onClick={handleTransfer}
                        disabled={loading || !id || Number(amount) <= 0}
                    />
                </div>
            </div>
        </div>
    );
}
