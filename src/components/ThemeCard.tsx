import React, { useState } from 'react';
import { Check, Moon } from 'lucide-react';
import { Card, SectionTitle } from './ui/Card';
import { ThemeAccent, ThemeMode, getTheme, saveTheme } from '../utils/theme';

const ACCENTS: { id: ThemeAccent; label: string; dark: string; light: string }[] = [
  { id: 'lime', label: 'Lime', dark: '#c6ff3d', light: '#4f7d00' },
  { id: 'green', label: 'Green', dark: '#2ee59d', light: '#0a8f5e' },
  { id: 'blue', label: 'Blue', dark: '#4da3ff', light: '#1d6fe8' },
];

/** Profile card: dark or light, and the accent color. Applies instantly. */
export const ThemeCard: React.FC = () => {
  const [theme, setTheme] = useState(getTheme);

  const update = (next: Partial<{ mode: ThemeMode; accent: ThemeAccent }>) => {
    const merged = { ...theme, ...next };
    setTheme(merged);
    saveTheme(merged);
  };

  return (
    <Card className="space-y-4">
      <SectionTitle>Appearance</SectionTitle>

      <div className="grid grid-cols-2 gap-2">
        {(['dark', 'light'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => update({ mode: m })}
            aria-pressed={theme.mode === m}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-bold capitalize ${
              theme.mode === m
                ? 'border-accent bg-accent text-accent-ink'
                : 'border-line bg-bg text-muted'
            }`}
          >
            {m === 'dark' && <Moon className="h-4 w-4" />}
            {m}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {ACCENTS.map((a) => {
          const on = theme.accent === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => update({ accent: a.id })}
              aria-pressed={on}
              className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl border text-xs font-bold ${
                on ? 'border-accent bg-accent/10 text-ink' : 'border-line bg-bg text-muted'
              }`}
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: theme.mode === 'light' ? a.light : a.dark }}
              >
                {on && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              </span>
              {a.label}
            </button>
          );
        })}
      </div>
    </Card>
  );
};
