export default function Field({ label, children }) {
  return (
    <label className="grid gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-400">
      {label}
      {children}
    </label>
  );
}

