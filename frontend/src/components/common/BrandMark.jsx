export default function BrandMark({ size = 'md', glowing = false }) {
  const box = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const text = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <div
      className={`${box} relative grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1e2438] to-[#0f121d] shadow-lg ring-1 ring-white/15 ${
        glowing ? 'shadow-[0_0_25px_rgba(56,189,248,0.35)] ring-[#38bdf8]/40' : ''
      }`}
    >
      <span className={`${text} font-black text-[#8de0ff] select-none tracking-tight`}>S</span>
    </div>
  );
}

