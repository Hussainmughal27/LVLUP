import { Food } from '../data/foods';
import { MealEntry } from './nutrition';

/** One way to say how much was eaten: portions, grams, pao, glasses, ml. */
export interface FoodUnit {
  id: string;
  label: string;
  amount: number; // grams (or ml for drinks) in one of this unit
  step: number;
  start: number;
  min: number;
  max: number;
}

const unit = (id: string, label: string, amount: number, step: number, start: number, min: number, max: number): FoodUnit => ({
  id,
  label,
  amount,
  step,
  start,
  min,
  max,
});

export const isLiquid = (food: Food) => food.group === 'drink';

/** The units offered for a food. The first one is the food's own portion. */
export function unitsFor(food: Food): FoodUnit[] {
  const own = unit('portion', food.serving, food.grams, 0.5, 1, 0.5, 20);
  if (isLiquid(food)) {
    const list = [own];
    if (food.grams !== 250) list.push(unit('glass', 'Glass · 250 ml', 250, 0.5, 1, 0.5, 20));
    if (food.grams !== 500) list.push(unit('large', 'Large · 500 ml', 500, 0.5, 1, 0.5, 10));
    list.push(unit('litre', 'Litre', 1000, 0.5, 1, 0.5, 5));
    list.push(unit('ml', 'ml', 1, 50, 250, 10, 5000));
    return list;
  }
  return [
    own,
    unit('g', 'Grams', 1, 10, 100, 5, 5000),
    unit('pao', 'Pao · 250 g', 250, 0.5, 1, 0.5, 20),
    unit('halfkg', '½ kg', 500, 1, 1, 1, 10),
  ];
}

export function clampQuantity(u: FoodUnit, qty: number): number {
  if (!Number.isFinite(qty)) return u.start;
  return Math.min(u.max, Math.max(u.min, qty));
}

/** The weight (or volume) eaten, for showing next to the calories. */
export function amountOf(u: FoodUnit, qty: number): number {
  return Math.round(u.amount * qty);
}

export function entryFor(food: Food, u: FoodUnit, qty: number): MealEntry {
  const servings = (u.amount * clampQuantity(u, qty)) / food.grams;
  return { key: food.name.toLowerCase(), name: food.name, servings, perKcal: food.kcal, perProteinG: food.proteinG };
}
