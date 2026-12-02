import React from 'react';
import { t } from '../i18n';

interface BrandHeroProps {
  className?: string;
}

/**
 * Original brand illustration: a barbell under three rising "level up"
 * chevrons, with an XP bar. Pure SVG, so it is tiny and has no licence issues.
 */
export const BrandHero: React.FC<BrandHeroProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 320 300"
    role="img"
    aria-label={t('welcome.heroAlt')}
    className={className}
  >
    <defs>
      <radialGradient id="hero-glow" cx="50%" cy="52%" r="50%">
        <stop offset="0%" className="[stop-color:var(--color-accent)]" stopOpacity="0.32" />
        <stop offset="70%" className="[stop-color:var(--color-accent)]" stopOpacity="0.05" />
        <stop offset="100%" className="[stop-color:var(--color-accent)]" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* glow + rings */}
    <circle cx="160" cy="158" r="150" fill="url(#hero-glow)" />
    <circle cx="160" cy="158" r="112" className="fill-none stroke-line" strokeWidth="1.5" strokeDasharray="3 9" strokeLinecap="round" />
    <circle cx="160" cy="158" r="78" className="fill-none stroke-line" strokeWidth="1.5" />

    {/* rising chevrons */}
    {[0, 1, 2].map((i) => (
      <path
        key={i}
        d={`M136 ${74 - i * 24} L160 ${50 - i * 24} L184 ${74 - i * 24}`}
        className="anim-chevron fill-none stroke-accent"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ animationDelay: `${(2 - i) * 0.22}s` }}
      />
    ))}

    {/* barbell */}
    <rect x="34" y="154" width="252" height="9" rx="4.5" className="fill-muted" />
    {/* left plates */}
    <rect x="62" y="108" width="20" height="101" rx="7" className="fill-accent" />
    <rect x="86" y="122" width="15" height="73" rx="6" className="fill-accent" fillOpacity="0.65" />
    <rect x="104" y="146" width="10" height="25" rx="3" className="fill-ink" fillOpacity="0.85" />
    {/* right plates */}
    <rect x="238" y="108" width="20" height="101" rx="7" className="fill-accent" />
    <rect x="219" y="122" width="15" height="73" rx="6" className="fill-accent" fillOpacity="0.65" />
    <rect x="206" y="146" width="10" height="25" rx="3" className="fill-ink" fillOpacity="0.85" />
    {/* grip */}
    <rect x="132" y="150" width="56" height="17" rx="5" className="fill-elevated stroke-line" strokeWidth="1.5" />

    {/* XP bar */}
    <rect x="80" y="252" width="160" height="12" rx="6" className="fill-elevated" />
    <rect x="80" y="252" width="104" height="12" rx="6" className="anim-xp fill-accent" />
  </svg>
);
