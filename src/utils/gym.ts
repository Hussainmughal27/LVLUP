import { EquipmentType } from '../types/fitness';
import { EXERCISES } from './planHelpers';

export const ALL_EQUIPMENT: EquipmentType[] = [
  'machine',
  'cable',
  'barbell',
  'dumbbell',
  'kettlebell',
  'band',
  'bodyweight',
];

export interface GymPreset {
  id: 'full' | 'home' | 'none';
  label: string;
  hint: string;
  has: EquipmentType[];
}

/** One tap gym setups. Exercises that need anything else are switched off. */
export const GYM_PRESETS: GymPreset[] = [
  { id: 'full', label: 'Full gym', hint: 'Machines, cables, barbells, dumbbells', has: ALL_EQUIPMENT },
  { id: 'home', label: 'Home gym', hint: 'Dumbbells, bands, kettlebell', has: ['dumbbell', 'kettlebell', 'band', 'bodyweight'] },
  { id: 'none', label: 'No equipment', hint: 'Bodyweight and bands only', has: ['bodyweight', 'band'] },
];

/** Exercise ids a gym with only this equipment does not have. */
export function unavailableFor(has: EquipmentType[]): string[] {
  return EXERCISES.filter((e) => !has.includes(e.equipment)).map((e) => e.id);
}
