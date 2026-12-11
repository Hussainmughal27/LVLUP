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

export const OPTIONAL_LIMITS = {
  goalWeight: [30, 250],
  waist: [40, 200],
} as const;

/** Body mass index from kilograms and centimetres, one decimal. */
export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

/** A plain, neutral reading of a BMI number. It is only a rough guide. */
export function bmiLabel(value: number): string {
  if (value < 18.5) return 'below the typical range';
  if (value < 25) return 'in the typical range';
  if (value < 30) return 'above the typical range';
  return 'well above the typical range';
}
