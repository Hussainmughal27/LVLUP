import React, { useState } from 'react';
import { APP_CONFIG } from '../config/app';
import { HEALTH, LEGAL_UPDATED, LegalSection, PRIVACY, TERMS } from '../data/legal';

const TABS = [
  { id: 'privacy', label: 'Privacy', sections: PRIVACY },
  { id: 'terms', label: 'Terms', sections: TERMS },
  { id: 'health', label: 'Health', sections: HEALTH },
] as const;

export type LegalTab = (typeof TABS)[number]['id'];

const Sections: React.FC<{ sections: LegalSection[] }> = ({ sections }) => (
  <div className="space-y-5">
    {sections.map((s) => (
      <section key={s.title} className="space-y-1.5">
        <h3 className="text-sm font-extrabold">{s.title}</h3>
        {s.body.map((p) => (
          <p key={p} className="text-sm leading-relaxed text-muted">
            {p}
          </p>
        ))}
      </section>
    ))}
  </div>
);

/** Privacy policy, terms and health notice, with three tabs. */
export const LegalPage: React.FC<{ initial?: LegalTab }> = ({ initial = 'privacy' }) => {
  const [tab, setTab] = useState<LegalTab>(initial);
  const current = TABS.find((x) => x.id === tab) ?? TABS[0];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface p-1" role="tablist">
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className={`min-h-10 rounded-xl text-xs font-extrabold ${
              tab === x.id ? 'bg-accent text-accent-ink' : 'text-muted'
            }`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <p className="text-xs font-semibold text-muted">Last updated {LEGAL_UPDATED}</p>
      <div key={tab} className="anim-page">
        <Sections sections={current.sections} />
      </div>
      {APP_CONFIG.contactEmail && (
        <p className="text-sm text-muted">
          Questions? Write to <span className="font-bold text-ink">{APP_CONFIG.contactEmail}</span>
        </p>
      )}
    </div>
  );
};
