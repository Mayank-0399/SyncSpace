import InfinityGlow from './InfinityGlow';

export default function BrandMark({ size = 'md', glowing = false, className = '' }) {
  const sizeConfig = {
    sm: {
      box: 'h-9 w-14 px-1',
      width: 48,
      height: 26,
      lineWidth: 2.2,
      headRadius: 1.8,
      trailLength: 26,
    },
    md: {
      box: 'h-10 w-16 px-1.5',
      width: 56,
      height: 30,
      lineWidth: 2.8,
      headRadius: 2.2,
      trailLength: 30,
    },
    lg: {
      box: 'h-12 w-20 px-2',
      width: 72,
      height: 38,
      lineWidth: 3.5,
      headRadius: 2.6,
      trailLength: 34,
    },
    xl: {
      box: 'h-20 w-36 p-2',
      width: 130,
      height: 68,
      lineWidth: 6,
      headRadius: 4.5,
      trailLength: 42,
    },
  };

  const current = sizeConfig[size] || sizeConfig.md;

  return (
    <div
      className={`${current.box} relative flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1b2234] via-[#101422] to-[#090c15] shadow-lg ring-1 ring-cyan-500/20 overflow-hidden transition-all duration-300 ${
        glowing ? 'shadow-[0_0_25px_rgba(56,189,248,0.3)] ring-cyan-400/40' : ''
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
