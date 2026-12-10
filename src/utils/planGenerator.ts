import { Experience, Goal, Routine, Sex } from '../types/fitness';
import { getExerciseById, getExerciseLoadType } from './planHelpers';

/**
 * Builds a weekly routine from a goal, the days a week the person can train and
 * the exercises their gym has. Pure and deterministic: the same inputs give the
 * same plan, so it is easy to test.
 */

type Pattern =
  | 'squat'
  | 'hinge'
  | 'glute'
  | 'lunge'
  | 'abduct'
  | 'hamcurl'
  | 'calves'
  | 'hpush'
  | 'hpull'
  | 'vpull'
  | 'vpush'
  | 'lateral'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'cardio';

// Best first. An exercise is skipped when the gym does not have it.
const POOL: Record<Pattern, string[]> = {
  squat: ['squat', 'goblet_squat', 'leg_press', 'hack_squat', 'smith_squat', 'dumbbell_sumo_squat', 'kettlebell_sumo_squat', 'bodyweight_squat'],
  hinge: ['romanian_deadlift', 'dumbbell_romanian_deadlift', 'sumo_deadlift', 'cable_pull_through', 'kettlebell_swing', 'back_extension', 'glute_bridge'],
  glute: ['hip_thrust', 'cable_glute_kickback', 'glute_bridge', 'banded_glute_bridge', 'donkey_kick', 'single_leg_glute_bridge'],
  lunge: ['bulgarian_split_squat', 'walking_lunge', 'dumbbell_reverse_lunge', 'dumbbell_step_up', 'bodyweight_squat'],
  abduct: ['hip_abduction_machine', 'banded_lateral_walk', 'fire_hydrant', 'hip_adduction_machine'],
  hamcurl: ['leg_curl', 'seated_leg_curl', 'dumbbell_romanian_deadlift', 'glute_bridge'],
  calves: ['calf_raise', 'seated_calf_raise'],
  hpush: ['dumbbell_bench_press', 'machine_chest_press', 'flat_chest_press', 'barbell_bench_press', 'incline_dumbbell_press', 'push_up', 'incline_push_up', 'knee_push_up'],
  hpull: ['seated_cable_row', 'chest_supported_row', 'one_arm_dumbbell_row', 'barbell_row', 'inverted_row', 'band_pull_apart'],
  vpull: ['lat_pulldown', 'close_grip_pulldown', 'assisted_pull_up', 'straight_arm_pulldown', 'pull_up', 'inverted_row'],
  vpush: ['dumbbell_shoulder_press', 'machine_shoulder_press', 'arnold_press', 'overhead_press', 'dumbbell_front_raise', 'push_up'],
  lateral: ['lateral_raise', 'cable_lateral_raise', 'rear_delt_fly', 'face_pull', 'band_pull_apart'],
  biceps: ['biceps_curl', 'hammer_curl', 'cable_curl', 'incline_dumbbell_curl'],
  triceps: ['rope_pushdown', 'triceps_pushdown', 'triceps_kickback', 'overhead_triceps_extension', 'bench_dip', 'dips'],
  core: ['plank', 'dead_bug', 'bicycle_crunch', 'crunch', 'reverse_crunch', 'cable_crunch', 'russian_twist', 'side_plank', 'lying_leg_raise'],
  cardio: ['incline_treadmill_walk', 'stationary_bike', 'rowing_machine', 'jump_rope', 'jumping_jacks', 'mountain_climber', 'burpee', 'squat_jump'],
};

interface Slot {
  pattern: Pattern;
  sets: number;
  reps: string;
}

interface DayTemplate {
  name: string;
  slots: Slot[];
}

const s = (pattern: Pattern, sets: number, reps: string): Slot => ({ pattern, sets, reps });

const DAYS: Record<string, DayTemplate> = {
  // Shape and tone: glutes, legs and waist first, upper body for balance
  glutesA: { name: 'Glutes and Hamstrings', slots: [s('hinge', 4, '8-10'), s('glute', 4, '10-12'), s('lunge', 3, '10-12'), s('hamcurl', 3, '12-15'), s('abduct', 3, '15-20'), s('core', 3, '15-20')] },
  glutesB: { name: 'Quads and Glutes', slots: [s('squat', 4, '8-12'), s('glute', 4, '10-15'), s('lunge', 3, '10-12'), s('abduct', 3, '15-20'), s('calves', 3, '15-20'), s('core', 3, '15-20')] },
  upperTone: { name: 'Upper Body and Core', slots: [s('hpush', 3, '10-12'), s('hpull', 3, '10-12'), s('vpush', 3, '10-12'), s('lateral', 3, '12-15'), s('triceps', 2, '12-15'), s('core', 3, '15-20')] },
  fullTone: { name: 'Full Body Tone', slots: [s('squat', 3, '10-12'), s('hpush', 3, '10-12'), s('hpull', 3, '10-12'), s('glute', 3, '12-15'), s('core', 3, '15-20')] },

  // Fat loss: full body with short rests and a finisher
  burnA: { name: 'Full Body Burn A', slots: [s('squat', 3, '12-15'), s('hpush', 3, '10-15'), s('hpull', 3, '10-15'), s('hinge', 3, '12-15'), s('core', 3, '15-20'), s('cardio', 1, '')] },
  burnB: { name: 'Full Body Burn B', slots: [s('lunge', 3, '12-15'), s('vpush', 3, '10-15'), s('vpull', 3, '10-15'), s('glute', 3, '12-15'), s('core', 3, '15-20'), s('cardio', 1, '')] },
  burnC: { name: 'Legs and Cardio', slots: [s('squat', 3, '12-15'), s('glute', 3, '12-15'), s('hamcurl', 3, '12-15'), s('calves', 3, '15-20'), s('cardio', 1, ''), s('cardio', 1, '')] },
  cardioCore: { name: 'Cardio and Core', slots: [s('cardio', 1, ''), s('cardio', 1, ''), s('cardio', 1, ''), s('core', 3, '15-20'), s('core', 3, '15-20')] },

  // Muscle
  push: { name: 'Push', slots: [s('hpush', 4, '6-10'), s('vpush', 3, '8-12'), s('hpush', 3, '10-12'), s('lateral', 3, '12-15'), s('triceps', 3, '10-15')] },
  pull: { name: 'Pull', slots: [s('vpull', 4, '8-12'), s('hpull', 3, '8-12'), s('hpull', 3, '10-12'), s('lateral', 3, '12-15'), s('biceps', 3, '10-15')] },
  legs: { name: 'Legs', slots: [s('squat', 4, '6-10'), s('hinge', 3, '8-12'), s('lunge', 3, '10-12'), s('hamcurl', 3, '10-15'), s('calves', 4, '12-15')] },
  upper: { name: 'Upper Body', slots: [s('hpush', 4, '6-10'), s('hpull', 4, '8-12'), s('vpush', 3, '8-12'), s('vpull', 3, '8-12'), s('biceps', 2, '10-15'), s('triceps', 2, '10-15')] },
  lower: { name: 'Lower Body', slots: [s('squat', 4, '6-10'), s('hinge', 3, '8-12'), s('lunge', 3, '10-12'), s('hamcurl', 3, '10-15'), s('calves', 3, '12-15'), s('core', 3, '12-15')] },
  fullA: { name: 'Full Body A', slots: [s('squat', 3, '8-12'), s('hpush', 3, '8-12'), s('hpull', 3, '8-12'), s('hinge', 3, '8-12'), s('core', 3, '12-15')] },
  fullB: { name: 'Full Body B', slots: [s('lunge', 3, '8-12'), s('vpush', 3, '8-12'), s('vpull', 3, '8-12'), s('glute', 3, '10-12'), s('core', 3, '12-15')] },

  // Strength: heavier, fewer reps
  strSquat: { name: 'Squat Day', slots: [s('squat', 5, '3-5'), s('hpush', 3, '6-8'), s('hpull', 3, '6-8'), s('core', 3, '10-12')] },
  strPress: { name: 'Press Day', slots: [s('vpush', 5, '3-5'), s('hinge', 3, '5-8'), s('vpull', 3, '6-8'), s('core', 3, '10-12')] },
  strPull: { name: 'Pull Day', slots: [s('hinge', 4, '3-5'), s('hpush', 4, '4-6'), s('hpull', 3, '6-8'), s('lunge', 3, '6-8')] },
};

const SPLITS: Record<Goal, Record<number, string[]>> = {
  shape: {
    2: ['glutesA', 'upperTone'],
    3: ['glutesA', 'upperTone', 'glutesB'],
    4: ['glutesA', 'upperTone', 'glutesB', 'fullTone'],
    5: ['glutesA', 'upperTone', 'glutesB', 'fullTone', 'glutesA'],
    6: ['glutesA', 'upperTone', 'glutesB', 'fullTone', 'glutesA', 'cardioCore'],
    7: ['glutesA', 'upperTone', 'glutesB', 'fullTone', 'glutesA', 'upperTone', 'cardioCore'],
  },
  fat_loss: {
    2: ['burnA', 'burnB'],
    3: ['burnA', 'burnB', 'burnC'],
    4: ['burnA', 'burnB', 'burnC', 'cardioCore'],
    5: ['burnA', 'burnB', 'burnC', 'cardioCore', 'burnA'],
    6: ['burnA', 'burnB', 'burnC', 'cardioCore', 'burnA', 'burnB'],
    7: ['burnA', 'burnB', 'burnC', 'cardioCore', 'burnA', 'burnB', 'cardioCore'],
  },
  muscle_gain: {
    2: ['fullA', 'fullB'],
    3: ['push', 'pull', 'legs'],
    4: ['upper', 'lower', 'upper', 'lower'],
    5: ['push', 'pull', 'legs', 'upper', 'lower'],
    6: ['push', 'pull', 'legs', 'push', 'pull', 'legs'],
    7: ['push', 'pull', 'legs', 'push', 'pull', 'legs', 'cardioCore'],
  },
  strength: {
    2: ['strSquat', 'strPress'],
    3: ['strSquat', 'strPress', 'strPull'],
    4: ['strSquat', 'strPress', 'strPull', 'lower'],
    5: ['strSquat', 'strPress', 'strPull', 'upper', 'lower'],
    6: ['strSquat', 'strPress', 'strPull', 'upper', 'lower', 'cardioCore'],
    7: ['strSquat', 'strPress', 'strPull', 'upper', 'lower', 'cardioCore', 'fullTone'],
  },
  general: {
    2: ['fullA', 'fullB'],
    3: ['fullA', 'fullB', 'fullTone'],
    4: ['upper', 'lower', 'fullA', 'fullB'],
    5: ['upper', 'lower', 'fullA', 'fullB', 'cardioCore'],
    6: ['upper', 'lower', 'fullA', 'fullB', 'fullTone', 'cardioCore'],
    7: ['upper', 'lower', 'fullA', 'fullB', 'fullTone', 'cardioCore', 'fullA'],
  },
};

const GOAL_TEXT: Record<Goal, { label: string; blurb: string }> = {
  shape: { label: 'Shape and tone', blurb: 'Glute and leg focus with upper body for balance. Moderate reps, steady progress.' },
  fat_loss: { label: 'Lose weight', blurb: 'Full body strength with cardio finishers. Keep rests short and stay consistent.' },
  muscle_gain: { label: 'Build muscle', blurb: 'Classic hypertrophy training. Add weight or reps whenever you can.' },
  strength: { label: 'Get stronger', blurb: 'Heavy compound lifts for low reps. Rest fully between sets.' },
  general: { label: 'General fitness', blurb: 'A balanced week of strength work and core.' },
};

export const PLAN_DAYS_OPTIONS = [2, 3, 4, 5, 6, 7] as const;

export interface PlanOptions {
  goal: Goal;
  daysPerWeek: number;
  /** Exercise ids the gym does not have. */
  unavailable: string[];
  sex?: Sex | null;
  experience?: Experience;
}

/**
 * The same goal means a different week for different people. Women who want muscle get the
 * glute and leg led split, men who want a good physique get the upper body led one.
 */
function splitGoal(goal: Goal, sex?: Sex | null): Goal {
  if (sex === 'female' && goal === 'muscle_gain') return 'shape';
  if (sex === 'male' && goal === 'shape') return 'muscle_gain';
  return goal;
}

/** Beginners start a set lighter on big lifts, advanced people add one on the first two lifts. */
function setsFor(base: number, index: number, experience?: Experience): number {
  if (experience === 'beginner' && base >= 4) return base - 1;
  if (experience === 'advanced' && index < 2 && base >= 3) return base + 1;
  return base;
}

/** One line under each goal when choosing it. */
export function goalHint(goal: Goal, sex?: Sex | null): string {
  switch (goal) {
    case 'shape':
      return sex === 'male'
        ? 'Broad shoulders, a strong chest and back, lean waist'
        : 'Tone up and shape glutes, legs and waist';
    case 'fat_loss':
      return 'Burn fat and keep your muscle';
    case 'muscle_gain':
      return sex === 'female' ? 'Build lean muscle with glute and leg focus' : 'Add size and strength steadily';
    case 'strength':
      return 'Lift heavier every few weeks';
    default:
      return 'Stay fit, healthy and consistent';
  }
}

/** Goal names as the person sees them. */
export function goalLabel(goal: Goal, sex?: Sex | null): string {
  if (goal === 'shape') return sex === 'male' ? 'Athletic look' : 'Shape and tone';
  if (goal === 'fat_loss') return 'Lose weight';
  return GOAL_TEXT[goal].label;
}

/**
 * Picks the first exercise of a pattern the gym has and that is not used yet today.
 * An exercise not yet used earlier in the week is preferred, so days do not repeat.
 */
function pick(pattern: Pattern, used: Set<string>, week: Set<string>, off: Set<string>): string | null {
  const ok = (id: string) => !off.has(id) && !used.has(id) && !!getExerciseById(id);
  return POOL[pattern].find((id) => ok(id) && !week.has(id)) ?? POOL[pattern].find(ok) ?? null;
}

/** Time based exercises count seconds, so they need an "s" target instead of a rep range. */
function targetFor(id: string, slot: Slot): { sets: number; reps: string } {
  const ex = getExerciseById(id);
  if (slot.pattern === 'cardio') {
    return ex?.equipment === 'machine' ? { sets: 1, reps: '600s' } : { sets: 4, reps: '40s' };
  }
  if (getExerciseLoadType(ex) === 'time') return { sets: slot.sets, reps: '30-45s' };
  return { sets: slot.sets, reps: slot.reps };
}

export function generatePlan({ goal, daysPerWeek, unavailable, sex, experience }: PlanOptions): Routine {
  const days = Math.min(7, Math.max(2, Math.round(daysPerWeek)));
  const off = new Set(unavailable);
  const keys = SPLITS[splitGoal(goal, sex)][days];
  const text = { ...GOAL_TEXT[goal], label: goalLabel(goal, sex) };

  const built: Routine['days'] = [];
  const week = new Set<string>();
  for (const key of keys) {
    const tpl = DAYS[key];
    const used = new Set<string>();
    const exercises: Routine['days'][number]['exercises'] = [];
    for (const [slotIndex, slot] of tpl.slots.entries()) {
      const id = pick(slot.pattern, used, week, off);
      if (!id) continue;
      used.add(id);
      week.add(id);
      exercises.push({ exerciseId: id, ...targetFor(id, { ...slot, sets: setsFor(slot.sets, slotIndex, experience) }) });
    }
    if (exercises.length > 0) built.push({ name: tpl.name, exercises });
  }

  // The same template can appear twice in a week (Glutes A on day 1 and 5): label them.
  const seen = new Map<string, number>();
  for (const d of built) {
    const n = (seen.get(d.name) ?? 0) + 1;
    seen.set(d.name, n);
    if (n > 1) d.name = `${d.name} ${n}`;
  }

  return {
    id: `plan-${goal}-${days}-${Date.now().toString(36)}`,
    name: `${text.label} plan`,
    level: experience === 'advanced' ? 'Advanced' : experience === 'intermediate' || days >= 4 ? 'Intermediate' : 'Beginner',
    daysPerWeek: String(days),
    goal: text.label,
    focus: goal,
    description: `${text.blurb} Built from the exercises your gym has.`,
    days: built,
  };
}

/** Every exercise id the generator can use, so tests can check none are missing from the library. */
export function allPoolIds(): string[] {
  return Array.from(new Set(Object.values(POOL).flat()));
}

export const GOAL_LABELS: Record<Goal, string> = {
  shape: GOAL_TEXT.shape.label,
  fat_loss: 'Lose weight',
  muscle_gain: GOAL_TEXT.muscle_gain.label,
  strength: GOAL_TEXT.strength.label,
  general: GOAL_TEXT.general.label,
};
