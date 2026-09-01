export function Button({ label, onClick, disabled = false }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            type="button"
            className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium leading-5 text-white shadow-sm transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
            {label}
        </button>
    );
}
