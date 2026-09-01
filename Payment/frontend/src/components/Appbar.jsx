import { useNavigate } from "react-router-dom";

export function Appbar() {
    const navigate = useNavigate();
    const firstName = localStorage.getItem("firstname") || "User";

    function logout() {
        localStorage.removeItem("token");
        localStorage.removeItem("firstname");
        navigate("/signin");
    }

    return (
        <div className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm">
            <div className="text-xl font-bold">Paytm App</div>
            <div className="flex items-center gap-4">
                <div className="hidden text-sm text-slate-600 sm:block">Hello, {firstName}</div>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-700">
                    {firstName[0]?.toUpperCase()}
                </div>
                <button
                    onClick={logout}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
                    type="button"
                >
                    Logout
                </button>
            </div>
        </div>
    );
}
