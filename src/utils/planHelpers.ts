import exercisesData from '../data/exercises.json';
import planData from '../data/plan.json';
import {
    Exercise,
    TrainingBlock,
    TrainingPlan,
    WeekdayKey,
} from '../types/fitness';

export const EXERCISES = exercisesData as Exercise[];
export const PLAN = planData as unknown as TrainingPlan;

const exerciseMap = new Map<string, Exercise>(
    EXERCISES.map((ex) => [ex.id, ex])
);

export function getExerciseById(id: string): Exercise | undefined {
    return exerciseMap.get(id);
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
    weekNumber: number; // 1-based; <= 0 if startDate is in the future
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