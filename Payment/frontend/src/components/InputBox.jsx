export function InputBox({ label, placeholder, type = "text", value, onChange }) {
    return (
        <div>
            <div className="py-2 text-left text-sm font-medium">
                {label}
            </div>

            <input
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                className="w-full rounded border border-slate-200 px-2 py-1"
            />
        </div>
    );
}
