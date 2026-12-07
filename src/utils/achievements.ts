import achievementData from '../data/achievements.json';
import { UserSettings, WorkoutSession, XPEvent } from '../types/fitness';
import { levelFromXP } from './level';
import { computeSessionVolumeKg, PLAN } from './planHelpers';
import { computeStreak } from './streak';
import { isValidWorkout, musclesInWeek, totalXP, weekStartISO } from './xp';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export const ACHIEVEMENTS = achievementData as unknown as AchievementDef[];

export function getAchievement(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

const DAY_MS = 24 * 60 * 60 * 1000;
const ALL_MUSCLES = 10;

/** Ids of every achievement the user's history satisfies right now. */
export function evaluateAchievements(input: {
  sessions: WorkoutSession[];
  xpEvents: XPEvent[];
  settings: Pick<UserSettings, 'startDate' | 'sickDays'>;
}): string[] {
  const { sessions, xpEvents, settings } = input;
  const valid = sessions
    .filter(isValidWorkout)
    .sort((a, b) => (a.finishedAt ?? a.startedAt) - (b.finishedAt ?? b.startedAt));
  const met = new Set<string>();

  const n = valid.length;
  if (n >= 1) met.add('first_workout');
  if (n >= 10) met.add('workouts_10');
  if (n >= 25) met.add('workouts_25');
  if (n >= 50) met.add('workouts_50');

  const prCount = xpEvents.filter((e) => e.kind === 'pr').length;
  if (prCount >= 1) met.add('first_pr');
  if (prCount >= 10) met.add('prs_10');

  const streak = computeStreak({
    startDate: settings.startDate,
    sessions: valid,
    sickDays: settings.sickDays,
    template: PLAN.week_template,
  });
  if (streak.best >= 7) met.add('streak_7');
  if (streak.best >= 14) met.add('streak_14');

  const weeklyCount = xpEvents.filter((e) => e.kind === 'weekly').length;
  if (weeklyCount >= 1) met.add('full_week');
  if (weeklyCount >= 4) met.add('month_done');

  const weeks = new Set(valid.map((s) => weekStartISO(s.date)));
  for (const w of weeks) {
    if (musclesInWeek(valid, w).size >= ALL_MUSCLES) {
      met.add('all_muscles_week');
      break;
    }
  }

  for (let i = 1; i < valid.length; i += 1) {
    const gap =
      (valid[i].finishedAt ?? valid[i].startedAt) -
      (valid[i - 1].finishedAt ?? valid[i - 1].startedAt);
    if (gap >= 7 * DAY_MS) {
      met.add('comeback');
      break;
    }
  }

  const volume = valid.reduce((sum, s) => sum + computeSessionVolumeKg(s), 0);
  if (volume >= 10000) met.add('volume_10t');

  const level = levelFromXP(totalXP(xpEvents)).level;
  if (level >= 5) met.add('level_5');
  if (level >= 10) met.add('level_10');

  return Array.from(met);
}
