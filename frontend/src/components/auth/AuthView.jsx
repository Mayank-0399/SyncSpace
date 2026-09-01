import { useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { apiFetch } from '../../api';
import { TOKEN_KEY } from '../../utils/constants';
import InfinityGlow from '../common/InfinityGlow';
import ThemeToggle from '../common/ThemeToggle';
import TypewriterHero from './TypewriterHero';
import AuthDoodles from './AuthDoodles';

export default function AuthView({ onAuthenticated, darkMode, onToggleTheme }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const isSignup = mode === 'signup';

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const payload = {
        email: form.email.trim(),
        password: form.password,
      };

      if (isSignup) payload.name = form.name.trim();

      const data = await apiFetch(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      localStorage.setItem(TOKEN_KEY, data.token);
      onAuthenticated(data.user);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6">
      <section className="auth-shell mx-auto grid min-h-[calc(100vh-48px)] w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200/80 bg-[#10121a]/95 shadow-2xl transition-colors duration-300 lg:grid-cols-[minmax(0,1fr)_430px] dark:border-zinc-800 dark:bg-[#0c0f17]">
        {/* Left Hero Section */}
        <div className="relative flex min-h-[560px] flex-col justify-between overflow-hidden p-7 sm:p-10 xl:p-12">
          <img src="/bgimage.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-10" />
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(10,13,20,.98),rgba(15,20,32,.85)_52%,rgba(8,38,44,.85))]" />

          {/* Large Ambient Background Infinity Logo */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-20">
            <div className="relative scale-110 sm:scale-125 md:scale-140 lg:scale-150">
              <div className="absolute -inset-12 rounded-full bg-cyan-500/10 blur-3xl" />
              <InfinityGlow
                width={540}
                height={270}
                lineWidth={15}
                headRadius={9}
                trailLength={50}
                speed={0.06}
                color="#38bdf8"
                coreColor="#ffffff"
              />
            </div>
          </div>

          <AuthDoodles />

          {/* Top Brand & Status Header */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                Sync<span className="bg-gradient-to-r from-[#38bdf8] via-[#60cdfc] to-[#8de0ff] bg-clip-text text-transparent">Space</span>
              </span>
              <span className="text-xs font-semibold tracking-wide text-zinc-400">
                Chat, presence & instant splits
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-950/40 px-3 py-1 text-xs font-bold text-emerald-300 shadow-sm backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Network
              </span>
              <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} className="lg:hidden" />
            </div>
          </div>

          {/* Center Typewriter Hero */}
          <div className="relative z-10 my-auto max-w-2xl py-12 sm:py-16">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-zinc-300 backdrop-blur">
              <Sparkles size={14} className="text-[#8de0ff]" />
              Shared Realtime Workspace
            </p>
            <h1 className="sync-title max-w-2xl text-4xl font-extrabold leading-[1.05] text-white sm:text-6xl lg:text-7xl">
              <TypewriterHero />
            </h1>
          </div>

          {/* Subtle footer decorative spacing */}
          <div className="relative z-10 flex items-center gap-2 text-xs font-semibold text-zinc-500">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400/60" />
            <span>End-to-end encrypted rooms & instant ledger</span>
          </div>
        </div>

        {/* Right Form Section */}
        <form
          onSubmit={submit}
          spellCheck="false"
          className="auth-form relative flex flex-col justify-center border-t border-slate-200/80 p-6 text-[#171923] transition-colors duration-300 sm:p-8 lg:border-l lg:border-t-0 dark:border-zinc-800 dark:text-white"
        >
          <div className="absolute right-6 top-6 hidden lg:block">
            <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} />
          </div>

          <div className="mb-6">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#157f8f] dark:text-[#8de0ff]">Account</p>
            <h2 className="mt-1.5 text-2xl font-extrabold sm:text-3xl">{isSignup ? 'Create your space' : 'Welcome back'}</h2>
            <p className="mt-1.5 text-sm font-medium text-slate-500 dark:text-zinc-400">
              {isSignup ? 'Welcome' : 'Continue to your synced workspace.'}
            </p>
          </div>

          {/* Mode switch */}
          <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/80 p-1 dark:bg-zinc-800/80">
            {['login', 'signup'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setMode(item);
                  setMessage('');
                }}
                className={`rounded-lg py-2.5 text-sm font-black capitalize transition-all ${
                  mode === item
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {item === 'signup' ? 'Sign up' : 'Login'}
              </button>
            ))}
          </div>

          <div className="grid gap-4">
            {isSignup && (
              <label className="grid gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300">
                Display name
                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  required
                  autoComplete="name"
                  placeholder="Mayank"
                  className="h-12 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#19a7b8] focus:ring-4 focus:ring-[#19a7b8]/15 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#38bdf8] dark:focus:ring-[#38bdf8]/20"
                />
              </label>
            )}

            <label className="grid gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300">
              Email address
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={updateField}
                required
                autoComplete="email"
                placeholder="you@example.com"
                className="h-12 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#19a7b8] focus:ring-4 focus:ring-[#19a7b8]/15 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#38bdf8] dark:focus:ring-[#38bdf8]/20"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300">
              Password
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={updateField}
                required
                minLength={8}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                placeholder="Minimum 8 characters"
                className="h-12 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#19a7b8] focus:ring-4 focus:ring-[#19a7b8]/15 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#38bdf8] dark:focus:ring-[#38bdf8]/20"
              />
            </label>
          </div>

          <p className="min-h-7 pt-2 text-xs font-bold text-red-500 dark:text-red-400">{message}</p>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary-black mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-black disabled:cursor-not-allowed disabled:opacity-60 dark:btn-primary-cyan"
          >
            <ShieldCheck size={18} />
            {loading ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
