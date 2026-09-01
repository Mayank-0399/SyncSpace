import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./Button";

const API_BASE_URL = "http://localhost:3000/api/v1";

export function Users() {
    const [filter, setFilter] = useState("");
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const timeout = setTimeout(async () => {
            try {
                setLoading(true);
                setError("");
                const token = localStorage.getItem("token");
                const response = await fetch(
                    `${API_BASE_URL}/user/bulk?filter=${encodeURIComponent(filter)}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                    }
                );
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.msg || "Could not load users");
                }

                setUsers(data.user || []);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timeout);
    }, [filter]);

    return (
        <div className="pt-8">
            <div className="text-lg font-bold">Users</div>
            <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="mt-3 w-full rounded border border-slate-200 px-3 py-2"
                placeholder="Search users..."
            />

            <div className="mt-4 space-y-3">
                {loading ? <div className="text-sm text-slate-500">Loading users...</div> : null}
                {error ? <div className="text-sm text-red-600">{error}</div> : null}
                {!loading && users.length === 0 ? (
                    <div className="text-sm text-slate-500">No users found.</div>
                ) : null}
                {users.map((user) => (
                    <User key={user._id} user={user} />
                ))}
            </div>
        </div>
    );
}

function User({ user }) {
    const navigate = useNavigate();
    const fullName = `${user.firstname} ${user.lastname}`;

    return (
        <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-700">
                    {user.firstname[0]?.toUpperCase()}
                </div>
                <div className="truncate font-medium">{fullName}</div>
            </div>
            <div className="w-28 shrink-0">
                <Button
                    label="Send Money"
                    onClick={() =>
                        navigate(`/send?id=${user._id}&name=${encodeURIComponent(fullName)}`)
                    }
                />
            </div>
        </div>
    );
}
