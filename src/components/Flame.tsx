import React from 'react';
import { FlameTier } from '../utils/streak';

const COLORS: Record<FlameTier, { outer: string; mid: string; inner: string; glow: string }> = {
  none: { outer: '#5d6272', mid: '#747a8c', inner: '#9aa0b0', glow: 'transparent' },
  blue: { outer: '#1d4ed8', mid: '#3b9bff', inner: '#d6ecff', glow: 'rgba(59,155,255,0.75)' },
  orange: { outer: '#dc4a0a', mid: '#fb923c', inner: '#fde7a0', glow: 'rgba(251,146,60,0.75)' },
  red: { outer: '#a31515', mid: '#ef4444', inner: '#ffd6d6', glow: 'rgba(239,68,68,0.8)' },
};

const FLAME_PATH =
  'M12 1.5c.9 5 7.2 8.2 7.2 15.2a7.2 7.2 0 0 1-14.4 0c0-3.6 2.2-5.6 3.6-8 .5 2 1.6 3 2.7 3.2C11 8.8 10.5 5.2 12 1.5z';
// Each inner layer is the same flame, smaller, growing from the same base point.
const layer = (scale: number) => `translate(12 23.9) scale(${scale}) translate(-12 -23.9)`;

interface FlameProps {
  tier: FlameTier;
  className?: string;
}

/** Three-layer flame that sways gently. Unlit (grey, still) when there is no streak. */
export const Flame: React.FC<FlameProps> = ({ tier, className = 'h-10 w-10' }) => {
  const c = COLORS[tier];
  const lit = tier !== 'none';
  const gid = `flame-grad-${tier}`;
  const gid2 = `flame-grad2-${tier}`;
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
        <linearGradient id={gid2} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={c.mid} />
          <stop offset="1" stopColor={c.inner} stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <g className={lit ? 'flame-outer' : ''}>
        <path d={FLAME_PATH} fill={`url(#${gid})`} />
      </g>
      <g className={lit ? 'flame-mid' : ''}>
        <path d={FLAME_PATH} transform={layer(0.78)} fill={`url(#${gid2})`} />
      </g>
      <g className={lit ? 'flame-inner' : ''}>
        <path d={FLAME_PATH} transform={layer(0.46)} fill={c.inner} fillOpacity="0.95" />
      </g>
    </svg>
  );
};
