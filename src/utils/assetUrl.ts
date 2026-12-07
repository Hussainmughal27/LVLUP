/**
 * Turns "/audio/x.mp3" into a URL that works on any host, including GitHub
 * Pages where the app lives under /lvlup/ instead of at the domain root.
 */
export function assetUrl(path: string): string;
export function assetUrl(path: string | undefined): string | undefined;
export function assetUrl(path: string | undefined): string | undefined {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  const base = import.meta.env.BASE_URL || '/';
  return base.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
}
