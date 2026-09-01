import { useEffect, useState } from 'react';
import InfinityGlow from './InfinityGlow';

export default function LoadingScreen() {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 450);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#090b11] px-4 text-white">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-coral-400/10 blur-[120px]" />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Animated glowing infinity comet logo */}
        <div className="relative mb-4 flex items-center justify-center">
          <div className="absolute -inset-8 rounded-full bg-cyan-500/25 blur-3xl animate-pulse" />
          <InfinityGlow
            width={280}
            height={140}
            lineWidth={11}
            headRadius={7}
            trailLength={45}
            color="#38bdf8"
            coreColor="#ffffff"
          />
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          <span className="bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-transparent">
            Sync Space
          </span>
        </h1>

        <p className="mt-2 min-h-6 text-sm font-medium text-zinc-400">
          Connecting to your workspace{dots}
        </p>

        {/* Shimmering progress bar */}
        <div className="mt-6 h-1.5 w-56 overflow-hidden rounded-full bg-zinc-800/80">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent animate-loader-shimmer" />
        </div>

        <div className="mt-8 flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-400 backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          Realtime sync ready
        </div>
      </div>
    </main>
  );
}
