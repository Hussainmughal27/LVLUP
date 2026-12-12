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

/** What one add action puts in the day: a food, how many portions, and what one portion holds. */
export interface MealEntry {
  key: string;
  name: string;
  servings: number;
  perKcal: number;
  perProteinG: number;
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

function mealFrom(entry: MealEntry, servings: number): Pick<Meal, 'kcal' | 'proteinG' | 'servings'> {
  return {
    servings: round3(servings),
    kcal: Math.round(entry.perKcal * servings),
    proteinG: Math.round(entry.perProteinG * servings),
  };
}

/** Adds a food to a day. The same food (same portion size) joins the entry already there. */
export function addMealEntry(meals: Meal[], entry: MealEntry, id: string, at: number): Meal[] {
  const i = meals.findIndex(
    (m) => m.key === entry.key && m.perKcal !== undefined && Math.abs(m.perKcal - entry.perKcal) < 0.5
  );
  if (i === -1) {
    return [
      ...meals,
      {
        id,
        at,
        name: entry.name,
        key: entry.key,
        perKcal: entry.perKcal,
        perProteinG: entry.perProteinG,
        ...mealFrom(entry, entry.servings),
      },
    ];
  }
  const old = meals[i];
  const total = (old.servings ?? 1) + entry.servings;
  const next = [...meals];
  next[i] = { ...old, ...mealFrom(entry, total) };
  return next;
}

/** One more portion of something already logged. Older entries without portion data count as one portion. */
export function addOneMore(meals: Meal[], id: string): Meal[] {
  return meals.map((m) => {
    if (m.id !== id) return m;
    const entry: MealEntry = {
      key: m.key ?? m.name.trim().toLowerCase(),
      name: m.name,
      servings: 1,
      perKcal: m.perKcal ?? m.kcal,
      perProteinG: m.perProteinG ?? m.proteinG,
    };
    return { ...m, key: entry.key, perKcal: entry.perKcal, perProteinG: entry.perProteinG, ...mealFrom(entry, (m.servings ?? 1) + 1) };
  });
}

/** 1.5 -> "1½", 0.5 -> "½", 2 -> "2", 0.8 -> "0.8" */
export function quantityLabel(q: number): string {
  if (Math.abs(q * 2 - Math.round(q * 2)) > 1e-9) return String(Math.round(q * 100) / 100);
  const whole = Math.floor(q);
  if (q - whole >= 0.5) return whole > 0 ? `${whole}½` : '½';
  return String(whole);
}

export function dayTotals(meals: Meal[]): { kcal: number; proteinG: number } {
  return meals.reduce(
    (acc, m) => ({ kcal: acc.kcal + m.kcal, proteinG: acc.proteinG + m.proteinG }),
    { kcal: 0, proteinG: 0 }
  );
}
