export type ThemeMode = 'dark' | 'light';
export type ThemeAccent = 'lime' | 'green' | 'blue';
export interface ThemeChoice {
  mode: ThemeMode;
  accent: ThemeAccent;
}

const KEY = 'lvlup-theme';
export const DEFAULT_THEME: ThemeChoice = { mode: 'dark', accent: 'lime' };

export function getTheme(): ThemeChoice {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<ThemeChoice>;
    return {
      mode: raw.mode === 'light' ? 'light' : 'dark',
      accent: raw.accent === 'green' || raw.accent === 'blue' ? raw.accent : 'lime',
    };
  } catch {
    return DEFAULT_THEME;
  }
}

/** Puts the theme on <html> (CSS reads the data attributes). */
export function applyTheme(theme: ThemeChoice): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme.mode);
  root.setAttribute('data-accent', theme.accent);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme.mode === 'light' ? '#F4F5F8' : '#0B0B0F');
}

export function saveTheme(theme: ThemeChoice): void {
  applyTheme(theme);
  try {
    localStorage.setItem(KEY, JSON.stringify(theme));
  } catch {
    // private mode: the theme still applies for this visit
  }
}
