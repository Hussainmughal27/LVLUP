/**
 * Common home and street foods for the quick-add list.
 * Values are rounded estimates for a typical serving. Real food varies with the cook and the portion,
 * so these are a starting point, not lab numbers.
 */
export type FoodGroup = 'bread' | 'curry' | 'snack' | 'drink' | 'fruit' | 'protein' | 'sweet';

export interface Food {
  name: string;
  emoji: string;
  serving: string;
  kcal: number;
  proteinG: number;
  group: FoodGroup;
}

export const FOOD_GROUPS: { id: FoodGroup; label: string }[] = [
  { id: 'bread', label: 'Roti & rice' },
  { id: 'curry', label: 'Curries' },
  { id: 'protein', label: 'Protein' },
  { id: 'snack', label: 'Snacks' },
  { id: 'drink', label: 'Drinks' },
  { id: 'fruit', label: 'Fruit & nuts' },
  { id: 'sweet', label: 'Sweet' },
];

export const FOODS: Food[] = [
  // Roti and rice
  { name: 'Roti', emoji: '🥙', serving: '1 medium', kcal: 100, proteinG: 3, group: 'bread' },
  { name: 'Paratha', emoji: '🥙', serving: '1 plain', kcal: 260, proteinG: 5, group: 'bread' },
  { name: 'Aloo paratha', emoji: '🥙', serving: '1', kcal: 320, proteinG: 6, group: 'bread' },
  { name: 'Naan', emoji: '🥙', serving: '1', kcal: 260, proteinG: 8, group: 'bread' },
  { name: 'Rice', emoji: '🍚', serving: '1 plate', kcal: 260, proteinG: 5, group: 'bread' },
  { name: 'Chicken biryani', emoji: '🍛', serving: '1 plate', kcal: 480, proteinG: 22, group: 'bread' },
  { name: 'Pulao', emoji: '🍚', serving: '1 plate', kcal: 400, proteinG: 10, group: 'bread' },
  { name: 'Bread slice', emoji: '🍞', serving: '1', kcal: 75, proteinG: 3, group: 'bread' },
  { name: 'Oats with milk', emoji: '🥣', serving: '1 bowl', kcal: 260, proteinG: 11, group: 'bread' },

  // Curries
  { name: 'Daal', emoji: '🍲', serving: '1 bowl', kcal: 180, proteinG: 10, group: 'curry' },
  { name: 'Chana curry', emoji: '🍛', serving: '1 bowl', kcal: 250, proteinG: 11, group: 'curry' },
  { name: 'Mixed sabzi', emoji: '🥗', serving: '1 bowl', kcal: 130, proteinG: 3, group: 'curry' },
  { name: 'Aloo gobi', emoji: '🥔', serving: '1 bowl', kcal: 160, proteinG: 3, group: 'curry' },
  { name: 'Chicken karahi', emoji: '🍗', serving: '1 serving', kcal: 360, proteinG: 28, group: 'curry' },
  { name: 'Chicken salan', emoji: '🍗', serving: '1 serving', kcal: 300, proteinG: 25, group: 'curry' },
  { name: 'Keema', emoji: '🥘', serving: '1 bowl', kcal: 340, proteinG: 22, group: 'curry' },
  { name: 'Nihari', emoji: '🍲', serving: '1 bowl', kcal: 450, proteinG: 26, group: 'curry' },
  { name: 'Haleem', emoji: '🥘', serving: '1 bowl', kcal: 350, proteinG: 20, group: 'curry' },
  { name: 'Aloo matar', emoji: '🥔', serving: '1 bowl', kcal: 190, proteinG: 5, group: 'curry' },
  { name: 'Aloo gosht', emoji: '🍖', serving: '1 bowl', kcal: 380, proteinG: 22, group: 'curry' },
  { name: 'Bhindi', emoji: '🥒', serving: '1 bowl', kcal: 150, proteinG: 3, group: 'curry' },
  { name: 'Palak (saag)', emoji: '🥬', serving: '1 bowl', kcal: 160, proteinG: 5, group: 'curry' },
  { name: 'Karela', emoji: '🥒', serving: '1 bowl', kcal: 140, proteinG: 3, group: 'curry' },
  { name: 'Baingan bharta', emoji: '🍆', serving: '1 bowl', kcal: 170, proteinG: 3, group: 'curry' },
  { name: 'Kadhi pakora', emoji: '🥣', serving: '1 bowl', kcal: 280, proteinG: 9, group: 'curry' },
  { name: 'Rajma', emoji: '🍲', serving: '1 bowl', kcal: 240, proteinG: 12, group: 'curry' },
  { name: 'Lobia', emoji: '🍲', serving: '1 bowl', kcal: 220, proteinG: 11, group: 'curry' },
  { name: 'Mash daal', emoji: '🍲', serving: '1 bowl', kcal: 200, proteinG: 11, group: 'curry' },
  { name: 'Moong daal', emoji: '🍲', serving: '1 bowl', kcal: 170, proteinG: 10, group: 'curry' },
  { name: 'Khichdi', emoji: '🍚', serving: '1 bowl', kcal: 300, proteinG: 10, group: 'curry' },
  { name: 'Chicken korma', emoji: '🍗', serving: '1 serving', kcal: 420, proteinG: 27, group: 'curry' },
  { name: 'Chicken handi', emoji: '🍗', serving: '1 serving', kcal: 380, proteinG: 28, group: 'curry' },
  { name: 'Butter chicken', emoji: '🍗', serving: '1 serving', kcal: 440, proteinG: 26, group: 'curry' },
  { name: 'Mutton karahi', emoji: '🍖', serving: '1 serving', kcal: 480, proteinG: 28, group: 'curry' },
  { name: 'Mutton curry', emoji: '🍖', serving: '1 serving', kcal: 420, proteinG: 26, group: 'curry' },
  { name: 'Paya', emoji: '🍲', serving: '1 bowl', kcal: 380, proteinG: 24, group: 'curry' },
  { name: 'Dahi', emoji: '🥣', serving: '1 bowl', kcal: 100, proteinG: 6, group: 'curry' },
  { name: 'Raita', emoji: '🥣', serving: '1 bowl', kcal: 70, proteinG: 3, group: 'curry' },

  // Protein
  { name: 'Egg, boiled', emoji: '🥚', serving: '1', kcal: 78, proteinG: 6, group: 'protein' },
  { name: 'Omelette', emoji: '🍳', serving: '2 eggs', kcal: 190, proteinG: 13, group: 'protein' },
  { name: 'Chicken breast, grilled', emoji: '🍗', serving: '150 g', kcal: 250, proteinG: 46, group: 'protein' },
  { name: 'Chicken tikka', emoji: '🍢', serving: '1 piece', kcal: 130, proteinG: 15, group: 'protein' },
  { name: 'Seekh kebab', emoji: '🍢', serving: '1', kcal: 140, proteinG: 10, group: 'protein' },
  { name: 'Chapli kebab', emoji: '🥩', serving: '1', kcal: 250, proteinG: 14, group: 'protein' },
  { name: 'Fish, fried', emoji: '🐟', serving: '1 piece', kcal: 250, proteinG: 20, group: 'protein' },
  { name: 'Whey protein', emoji: '🥤', serving: '1 scoop', kcal: 120, proteinG: 24, group: 'protein' },

  // Snacks
  { name: 'Samosa', emoji: '🥟', serving: '1', kcal: 260, proteinG: 4, group: 'snack' },
  { name: 'Pakora', emoji: '🍤', serving: '4 pieces', kcal: 200, proteinG: 5, group: 'snack' },
  { name: 'Chana chaat', emoji: '🥗', serving: '1 bowl', kcal: 220, proteinG: 9, group: 'snack' },
  { name: 'Chicken roll', emoji: '🌯', serving: '1', kcal: 450, proteinG: 22, group: 'snack' },
  { name: 'Shawarma', emoji: '🌯', serving: '1', kcal: 480, proteinG: 24, group: 'snack' },
  { name: 'Pizza', emoji: '🍕', serving: '1 slice', kcal: 285, proteinG: 12, group: 'snack' },
  { name: 'Biscuits', emoji: '🍪', serving: '2', kcal: 90, proteinG: 1, group: 'snack' },

  // Drinks
  { name: 'Milk', emoji: '🥛', serving: '1 glass', kcal: 150, proteinG: 8, group: 'drink' },
  { name: 'Chai with sugar', emoji: '☕', serving: '1 cup', kcal: 90, proteinG: 2, group: 'drink' },
  { name: 'Sweet lassi', emoji: '🥛', serving: '1 glass', kcal: 250, proteinG: 7, group: 'drink' },
  { name: 'Salted lassi', emoji: '🥛', serving: '1 glass', kcal: 150, proteinG: 7, group: 'drink' },
  { name: 'Cola', emoji: '🥤', serving: '1 can', kcal: 140, proteinG: 0, group: 'drink' },

  // Fruit and nuts
  { name: 'Banana', emoji: '🍌', serving: '1', kcal: 105, proteinG: 1, group: 'fruit' },
  { name: 'Apple', emoji: '🍎', serving: '1', kcal: 95, proteinG: 0, group: 'fruit' },
  { name: 'Mango', emoji: '🥭', serving: '1', kcal: 200, proteinG: 2, group: 'fruit' },
  { name: 'Dates', emoji: '🌰', serving: '3', kcal: 70, proteinG: 1, group: 'fruit' },
  { name: 'Almonds', emoji: '🌰', serving: '10', kcal: 70, proteinG: 3, group: 'fruit' },
  { name: 'Peanuts', emoji: '🥜', serving: 'handful', kcal: 170, proteinG: 7, group: 'fruit' },
  { name: 'Peanut butter', emoji: '🥜', serving: '1 tbsp', kcal: 95, proteinG: 4, group: 'fruit' },

  // Sweet
  { name: 'Gulab jamun', emoji: '🍮', serving: '1', kcal: 150, proteinG: 2, group: 'sweet' },
  { name: 'Kheer', emoji: '🥣', serving: '1 bowl', kcal: 250, proteinG: 6, group: 'sweet' },
  { name: 'Halwa', emoji: '🍰', serving: '1 serving', kcal: 300, proteinG: 3, group: 'sweet' },
  { name: 'Puri', emoji: '🍘', serving: '1', kcal: 150, proteinG: 3, group: 'sweet' },
];

const EMOJI_BY_NAME = new Map(FOODS.map((f) => [f.name.toLowerCase(), f.emoji]));

/** The picture for a logged meal. Names like "Roti ×2" use the base food, and your own foods get a plate. */
export function emojiFor(mealName: string): string {
  const base = mealName.replace(/\s×.*$/, '').trim().toLowerCase();
  return EMOJI_BY_NAME.get(base) ?? '🍽️';
}
