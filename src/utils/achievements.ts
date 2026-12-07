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
  category: string;
}

export const ACHIEVEMENT_CATEGORIES = ['Workouts', 'Consistency', 'Strength', 'Challenges', 'Levels'];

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
  if (n >= 100) met.add('workouts_100');

  const prCount = xpEvents.filter((e) => e.kind === 'pr').length;
  if (prCount >= 1) met.add('first_pr');
  if (prCount >= 10) met.add('prs_10');
  if (prCount >= 25) met.add('prs_25');

  const streak = computeStreak({
    startDate: settings.startDate,
    sessions: valid,
    sickDays: settings.sickDays,
    template: PLAN.week_template,
  });
  if (streak.best >= 7) met.add('streak_7');
  if (streak.best >= 14) met.add('streak_14');
  if (streak.best >= 30) met.add('streak_30');

  const weeklyCount = xpEvents.filter((e) => e.kind === 'weekly').length;
  if (weeklyCount >= 1) met.add('full_week');
  if (weeklyCount >= 4) met.add('month_done');
  if (weeklyCount >= 8) met.add('weeks_8');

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
  if (volume >= 50000) met.add('volume_50t');
  if (volume >= 100000) met.add('volume_100t');

  const doneSets = valid.reduce(
    (sum, s) =>
      sum +
      s.exercises.reduce(
        (a, e) => a + e.sets.filter((x) => x.done && x.setType !== 'warmup').length,
        0
      ),
    0
  );
  if (doneSets >= 500) met.add('sets_500');

  for (const s of valid) {
    const end = new Date(s.finishedAt ?? s.startedAt);
    if (end.getHours() < 7) met.add('early_bird');
    if (end.getHours() >= 21) met.add('night_owl');
    // 90 min to 4 h: a session left open overnight must not count
    const len = s.finishedAt ? s.finishedAt - s.startedAt : 0;
    if (len >= 90 * 60 * 1000 && len <= 4 * 60 * 60 * 1000) met.add('marathon');
  }

  for (const w of weeks) {
    const m = musclesInWeek(valid, w);
    if (m.has('quads') && m.has('hamstrings') && m.has('glutes')) {
      met.add('leg_day');
      break;
    }
  }

  const level = levelFromXP(totalXP(xpEvents)).level;
  if (level >= 5) met.add('level_5');
  if (level >= 10) met.add('level_10');
  if (level >= 15) met.add('level_15');

  return Array.from(met);
}
