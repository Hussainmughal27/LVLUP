import exercisesData from '../data/exercises.json';
import planData from '../data/plan.json';
import {
  Exercise,
  LoadType,
  MuscleGroup,
  TrainingBlock,
  TrainingPlan,
  WeekdayKey,
  WorkoutSession,
} from '../types/fitness';

export const EXERCISES = exercisesData as unknown as Exercise[];
export const PLAN = planData as unknown as TrainingPlan;

const exerciseMap = new Map<string, Exercise>(
  EXERCISES.map((ex) => [ex.id, ex])
);

export function getExerciseById(id: string): Exercise | undefined {
  return exerciseMap.get(id);
}

export function getExerciseLoadType(exercise?: Exercise): LoadType {
  return exercise?.loadType ?? 'weight';
}

export interface ParsedRepTarget {
  min: number;
  max: number;
  isTime?: boolean;
}

export function parseRepTarget(str: string): ParsedRepTarget {
  const trimmed = str.trim().toLowerCase();
  const isTime = /\d+\s*s\b/.test(trimmed);
  const rangeMatch = trimmed.match(/(\d+)\s*[-–]\s*(\d+)/);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    const max = Number(rangeMatch[2]);
    return isTime ? { min, max, isTime: true } : { min, max };
  }
  const singleMatch = trimmed.match(/(\d+)/);
  if (singleMatch) {
    const val = Number(singleMatch[1]);
    return isTime ? { min: val, max: val, isTime: true } : { min: val, max: val };
  }
  return { min: 8, max: 12 };
}

const LOWER_BODY_MUSCLES: MuscleGroup[] = [
  'quads',
  'hamstrings',
  'glutes',
  'calves',
];

export function getWeightIncrementKg(muscle: MuscleGroup): number {
  return LOWER_BODY_MUSCLES.includes(muscle) ? 5 : 2.5;
}

export function computeSessionVolumeKg(session: WorkoutSession): number {
  let total = 0;
  for (const exLog of session.exercises) {
    const ex = getExerciseById(exLog.exerciseId);
    if (getExerciseLoadType(ex) !== 'weight') continue;
    for (const set of exLog.sets) {
      if (set.done) {
        total += set.weightKg * set.reps;
      }
    }
  }
  return Math.round(total * 10) / 10;
}

export function countDoneSets(session: WorkoutSession): {
  done: number;
  total: number;
} {
  let done = 0;
  let total = 0;
  for (const exLog of session.exercises) {
    for (const set of exLog.sets) {
      total += 1;
      if (set.done) done += 1;
    }
  }
  return { done, total };
}

export function formatDurationMinutes(
  startedAt: number,
  finishedAt?: number
): string {
  const end = finishedAt ?? Date.now();
  const mins = Math.max(1, Math.round((end - startedAt) / 60000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export const WEEKDAY_ORDER: WeekdayKey[] = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
];

export function getTodayWeekdayKey(date = new Date()): WeekdayKey {
  const map: WeekdayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[date.getDay()];
}

export function formatDisplayDate(date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export interface ProgramProgressInfo {
  weekNumber: number;
  isPreStart: boolean;
  currentBlock: TrainingBlock;
}

export function getProgramProgress(
  startDateISO: string,
  today = new Date()
): ProgramProgressInfo {
  const [y, m, d] = startDateISO.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const current = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const msPerDay = 1000 * 60 * 60 * 24;
  const diffDays = Math.floor((current.getTime() - start.getTime()) / msPerDay);

  if (diffDays < 0) {
    return {
      weekNumber: 1,
      isPreStart: true,
      currentBlock: PLAN.blocks[0],
    };
  }

  const rawWeek = Math.floor(diffDays / 7) + 1;
  const clampedWeek = Math.min(Math.max(rawWeek, 1), 24);

  const matchedBlock =
    PLAN.blocks.find(
      (b) => clampedWeek >= b.weeks[0] && clampedWeek <= b.weeks[1]
    ) ?? PLAN.blocks[0];

  return {
    weekNumber: rawWeek,
    isPreStart: false,
    currentBlock: matchedBlock,
  };
}