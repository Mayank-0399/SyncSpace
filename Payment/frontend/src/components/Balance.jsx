export function Balance({ value }) {
    const formattedBalance = Number(value || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2,
    });

    return (
        <div className="flex items-center gap-3 text-lg">
            <div className="font-bold">Your balance</div>
            <div>Rs {formattedBalance}</div>
        </div>
    );
}
