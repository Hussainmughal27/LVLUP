export type MuscleGroup =
    | 'chest'
    | 'back'
    | 'shoulders'
    | 'biceps'
    | 'triceps'
    | 'quads'
    | 'hamstrings'
    | 'glutes'
    | 'calves'
    | 'core';

export type EquipmentType =
    | 'dumbbell'
    | 'cable'
    | 'machine'
    | 'barbell'
    | 'bodyweight';

export interface Exercise {
    id: string;
    name: string;
    muscle: MuscleGroup;
    equipment: EquipmentType;
    cues: string[];
    media: string | null;
}

export interface TrainingBlock {
    id: string;
    name: string;
    weeks: [number, number];
}

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface PlannedExercise {
    exerciseId: string;
    sets: number;
    reps: string;
}

export interface TrainingPlan {
    blocks: TrainingBlock[];
    week_template: Record<WeekdayKey, string>;
    days: Record<string, PlannedExercise[]>;
}

export interface UserSettings {
    startDate: string; // YYYY-MM-DD
    locale: 'en';
}

export type TabId = 'today' | 'plan' | 'exercises' | 'progress';