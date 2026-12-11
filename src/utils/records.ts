import { LoadType, WorkoutSession } from '../types/fitness';
import { getExerciseById, getExerciseLoadType } from './planHelpers';

export interface RecordEntry {
  exerciseId: string;
  loadType: LoadType;
  /** Best weight set, in kg (0 for bodyweight and time exercises). */
  weightKg: number;
  /** Reps, or seconds for time exercises. */
  reps: number;
  /** The number used to rank sets: estimated 1RM, or reps/seconds when there is no weight. */
  score: number;
  /** Day the record was set (YYYY-MM-DD). */
  date: string;
}

/** Best set per exercise across all finished workouts, with the day it was set. */
export function computeRecords(sessions: WorkoutSession[]): RecordEntry[] {
  const done = sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);
  const best = new Map<string, RecordEntry>();

  for (const session of done) {
    for (const log of session.exercises) {
      const loadType = log.loadType ?? getExerciseLoadType(getExerciseById(log.exerciseId));
      for (const set of log.sets) {
        if (!set.done || set.setType === 'warmup' || set.reps <= 0) continue;
        const weighted = loadType === 'weight' && set.weightKg > 0;
        const score = weighted ? set.weightKg * (1 + set.reps / 30) : set.reps;
        const prev = best.get(log.exerciseId);
        if (!prev || score > prev.score) {
          best.set(log.exerciseId, {
            exerciseId: log.exerciseId,
            loadType,
            weightKg: weighted ? set.weightKg : 0,
            reps: set.reps,
            score,
            date: session.date,
          });
        }
      }
    }
  }
  return Array.from(best.values());
}

/** Newest records first. */
export function recentRecords(records: RecordEntry[]): RecordEntry[] {
  return [...records].sort((a, b) => b.date.localeCompare(a.date) || b.score - a.score);
}
