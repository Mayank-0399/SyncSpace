import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle({ darkMode, onToggle, className = '' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Toggle dark mode"
      className={`relative grid h-11 w-11 place-items-center rounded-xl border border-slate-200/80 bg-white/90 text-slate-700 shadow-sm backdrop-blur transition-all duration-200 hover:scale-105 hover:bg-slate-50 hover:text-slate-950 active:scale-95 dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white ${className}`}
      title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {darkMode ? (
        <Sun size={19} className="text-amber-300 transition-transform duration-300 rotate-0 hover:rotate-45" />
      ) : (
        <Moon size={19} className="text-slate-700 transition-transform duration-300 -rotate-12 hover:rotate-0" />
      )}
    </button>
  );
}

