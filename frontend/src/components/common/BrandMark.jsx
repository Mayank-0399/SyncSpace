import InfinityGlow from './InfinityGlow';

export default function BrandMark({ size = 'md', glowing = false, className = '' }) {
  const sizeConfig = {
    sm: {
      box: 'h-9 w-12',
      width: 44,
      height: 24,
      lineWidth: 2.5,
      headRadius: 2,
      trailLength: 26,
    },
    md: {
      box: 'h-11 w-14',
      width: 52,
      height: 28,
      lineWidth: 3.2,
      headRadius: 2.6,
      trailLength: 32,
    },
    lg: {
      box: 'h-14 w-18',
      width: 68,
      height: 36,
      lineWidth: 4.2,
      headRadius: 3.4,
      trailLength: 38,
    },
    xl: {
      box: 'h-24 w-36',
      width: 140,
      height: 72,
      lineWidth: 8,
      headRadius: 6,
      trailLength: 45,
    },
  };

  const current = sizeConfig[size] || sizeConfig.md;

  return (
    <div
      className={`${current.box} relative flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1e2438] to-[#0f121d] shadow-lg ring-1 ring-white/15 overflow-hidden transition-all duration-300 ${
        glowing ? 'shadow-[0_0_25px_rgba(56,189,248,0.35)] ring-[#38bdf8]/40' : ''
      } ${className}`}
    >
      <InfinityGlow
        width={current.width}
        height={current.height}
        lineWidth={current.lineWidth}
        headRadius={current.headRadius}
        trailLength={current.trailLength}
        color="#38bdf8"
        coreColor="#ffffff"
      />
    </div>
  );
}
