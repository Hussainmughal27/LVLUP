import { Goal, Meal, Sex, UserSettings } from '../types/fitness';

export interface DailyTargets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

// How active a week is, from the training days. Mostly sitting plus training.
const ACTIVITY: Record<number, number> = { 2: 1.375, 3: 1.45, 4: 1.5, 5: 1.55, 6: 1.6, 7: 1.65 };

// Share of maintenance calories eaten for each goal.
const GOAL_FACTOR: Record<Goal, number> = {
  fat_loss: 0.8,
  shape: 0.93,
  muscle_gain: 1.1,
  strength: 1.05,
  general: 1,
};

// Grams of protein per kg of body weight.
const PROTEIN_PER_KG: Record<Goal, number> = {
  fat_loss: 2,
  shape: 1.8,
  muscle_gain: 1.8,
  strength: 1.8,
  general: 1.6,
};

/** Mifflin St Jeor resting energy, in kcal a day. */
function restingKcal(sex: Sex | null, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (sex === 'male') return base + 5;
  if (sex === 'female') return base - 161;
  return base - 78; // halfway, when sex is not given
}

/**
 * A starting estimate of daily calories and protein. Everyone differs, so it is a
 * starting point to adjust from real weight changes, not a medical figure.
 */
export function dailyTargets(
  s: Pick<UserSettings, 'sex' | 'ageYears' | 'heightCm' | 'weightKg' | 'goal' | 'trainingDays'>
): DailyTargets | null {
  if (s.ageYears === null || s.heightCm === null || s.weightKg === null) return null;
  const maintenance =
    restingKcal(s.sex, s.weightKg, s.heightCm, s.ageYears) *
    (ACTIVITY[Math.min(7, Math.max(2, s.trainingDays))] ?? 1.45);
  // Never plan below a basic safe amount, even for fat loss
  const floor = s.sex === 'male' ? 1500 : 1200;
  const kcal = Math.max(floor, Math.round((maintenance * GOAL_FACTOR[s.goal]) / 10) * 10);
  const proteinG = Math.round(s.weightKg * PROTEIN_PER_KG[s.goal]);
  const fatG = Math.round((kcal * 0.25) / 9);
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return { kcal, proteinG, carbsG, fatG };
}

export function dayTotals(meals: Meal[]): { kcal: number; proteinG: number } {
  return meals.reduce(
    (acc, m) => ({ kcal: acc.kcal + m.kcal, proteinG: acc.proteinG + m.proteinG }),
    { kcal: 0, proteinG: 0 }
  );
}

/** Foods eaten recently, newest first, one per name, so they can be added again in one tap. */
export function recentFoods(log: Record<string, Meal[]>, limit = 8): Meal[] {
  const all = Object.keys(log)
    .sort()
    .reverse()
    .flatMap((d) => [...log[d]].sort((a, b) => b.at - a.at));
  const seen = new Set<string>();
  const out: Meal[] = [];
  for (const m of all) {
    const key = m.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(m);
    if (out.length >= limit) break;
  }
  return out;
}
