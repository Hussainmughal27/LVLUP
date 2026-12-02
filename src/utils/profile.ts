export const LIMITS = {
  age: [10, 99],
  height: [100, 230],
  weight: [30, 250],
} as const;

/** "184" or "66,5" -> number, or null when empty / out of range. */
export function parseBounded(
  value: string,
  [min, max]: readonly [number, number]
): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 10) / 10;
}

export function cleanName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, 30);
}
