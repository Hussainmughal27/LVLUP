import { LoadType, SetLog, WeightUnit } from '../../types/fitness';
import { formatWeight } from '../../utils/planHelpers';

/** One finished set as text: "60 kg × 8", "40s" or "12 reps". */
export function setLine(loadType: LoadType, s: SetLog, unit: WeightUnit): string {
  if (loadType === 'time') return `${s.reps}s`;
  if (loadType === 'bodyweight') return `${s.reps} reps`;
  return `${formatWeight(s.weightKg, unit)} × ${s.reps}`;
}
