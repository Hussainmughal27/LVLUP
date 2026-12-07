import React from 'react';
import { FlameTier } from '../utils/streak';

const COLORS: Record<FlameTier, { outer: string; mid: string; inner: string; glow: string }> = {
  none: { outer: '#6b7080', mid: '#7d8394', inner: '#9aa0b0', glow: 'transparent' },
  blue: { outer: '#2563eb', mid: '#3b9bff', inner: '#cfe8ff', glow: 'rgba(59,155,255,0.75)' },
  orange: { outer: '#ea580c', mid: '#fb923c', inner: '#fde68a', glow: 'rgba(251,146,60,0.75)' },
  red: { outer: '#b91c1c', mid: '#ef4444', inner: '#fecaca', glow: 'rgba(239,68,68,0.8)' },
};

interface FlameProps {
  tier: FlameTier;
  className?: string;
}

/** Animated flame. Unlit (grey, still) when there is no streak. */
export const Flame: React.FC<FlameProps> = ({ tier, className = 'h-10 w-10' }) => {
  const c = COLORS[tier];
  const lit = tier !== 'none';
  const gid = `flame-grad-${tier}`;
  return (
    <svg
      viewBox="0 0 24 28"
      className={`${className} ${lit ? 'flame' : ''} ${tier === 'red' ? 'flame-fast' : ''}`}
      style={{ ['--flame-glow' as string]: c.glow }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={c.outer} />
          <stop offset="1" stopColor={c.mid} />
        </linearGradient>
      </defs>
      <g className={lit ? 'flame-outer' : ''}>
        <path
          d="M12 1.5c.9 5 7.2 8.2 7.2 15.2a7.2 7.2 0 0 1-14.4 0c0-3.6 2.2-5.6 3.6-8 .5 2 1.6 3 2.7 3.2C11 8.8 10.5 5.2 12 1.5z"
          fill={`url(#${gid})`}
        />
      </g>
      <g className={lit ? 'flame-inner' : ''}>
        <path
          d="M12 14.2c.6 1.9 3.4 3 3.4 5.6a3.4 3.4 0 0 1-6.8 0c0-1.8 1.2-2.4 1.7-3.6.4.8.9 1 1.4.9-.1-1.2-.2-2 .3-2.9z"
          fill={c.inner}
        />
      </g>
    </svg>
  );
};
