import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Appbar } from "../components/Appbar";
import { Balance } from "../components/Balance";
import { Users } from "../components/Users";

const API_BASE_URL = "http://localhost:3000/api/v1";

export const Dashboard = () => {
    const navigate = useNavigate();
    const [balance, setBalance] = useState(0);
    const [error, setError] = useState("");

    useEffect(() => {
        const token = localStorage.getItem("token");

        if (!token) {
            navigate("/signin");
            return;
        }

        async function fetchBalance() {
            try {
                const response = await fetch(`${API_BASE_URL}/account/balance`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.msg || "Could not fetch balance");
                }

                setBalance(data.balance);
            } catch (err) {
                setError(err.message);
            }
        }

        fetchBalance();
    }, [navigate]);

    return (
        <div>
            <Appbar />

            <div className="m-8">
                <Balance value={balance} />
                {error ? <div className="pt-3 text-sm text-red-600">{error}</div> : null}
                <Users />
            </div>
        </div>
    );
};
