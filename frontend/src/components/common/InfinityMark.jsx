import { useId } from 'react';

export default function InfinityMark({ className = '' }) {
  const gradient = useId().replace(/:/g, '');
  const path = 'M80 40 C65 18 56 10 39 10 C22 10 10 23 10 40 C10 57 23 70 40 70 C56 70 67 58 80 40 C94 20 105 10 121 10 C138 10 150 23 150 40 C150 57 138 70 121 70 C104 70 94 58 80 40';
  return <svg className={`infinity-mark ${className}`} viewBox="0 0 160 80" fill="none" aria-hidden="true">
    <defs><linearGradient id={gradient} x1="10" y1="10" x2="150" y2="70" gradientUnits="userSpaceOnUse">
      <stop stopColor="#a78bfa"/><stop offset=".5" stopColor="#7c3aed"/><stop offset="1" stopColor="#38bdf8"/>
    </linearGradient></defs>
    <path d={path} stroke={`url(#${gradient})`} strokeWidth="7" strokeLinecap="round" opacity=".24"/>
    <path className="infinity-trace" d={path} pathLength="100" stroke={`url(#${gradient})`} strokeWidth="7" strokeLinecap="round"/>
  </svg>;
}
