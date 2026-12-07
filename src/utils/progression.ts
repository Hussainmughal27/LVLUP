import { storage } from '../storage';
import { AchievementState, UserSettings, WorkoutSession, XPEvent } from '../types/fitness';
import { AchievementDef, evaluateAchievements, getAchievement } from './achievements';
import { LevelInfo, levelFromXP } from './level';
import { computeSessionEvents, isValidWorkout, totalXP } from './xp';

export interface AwardResult {
  events: XPEvent[]; // XP actually added by this workout
  earnedXP: number;
  before: LevelInfo;
  after: LevelInfo;
  newAchievements: AchievementDef[];
  validWorkout: boolean;
}

/** Awards XP and achievements for a just-finished workout. Safe to call twice. */
export async function awardForSession(
  session: WorkoutSession,
  settings: UserSettings
): Promise<AwardResult> {
  const [sessions, existing] = await Promise.all([
    storage.listSessions(),
    storage.listXPEvents(),
  ]);
  const before = levelFromXP(totalXP(existing));

  const candidates = computeSessionEvents(session, sessions);
  const added = await storage.addXPEvents(candidates);
  const allEvents = [...existing, ...added];

  const withThis = sessions.some((s) => s.id === session.id) ? sessions : [...sessions, session];
  const metIds = evaluateAchievements({ sessions: withThis, xpEvents: allEvents, settings });
  const unlocked = await storage.addAchievements(
    metIds.map((id): AchievementState => ({ id, unlockedAt: Date.now() }))
  );

  const earnedXP = totalXP(added);
  return {
    events: added,
    earnedXP,
    before,
    after: levelFromXP(totalXP(allEvents)),
    newAchievements: unlocked
      .map((a) => getAchievement(a.id))
      .filter((a): a is AchievementDef => !!a),
    validWorkout: isValidWorkout(session),
  };
}

/**
 * For people who already trained before XP existed (or restored an old
 * backup): pay XP for past workouts once, oldest first. Does nothing if any
 * XP already exists.
 */
export async function backfillProgression(settings: UserSettings): Promise<boolean> {
  const [sessions, existing] = await Promise.all([
    storage.listSessions(),
    storage.listXPEvents(),
  ]);
  if (existing.length > 0) return false;
  const past = sessions
    .filter((s) => s.status === 'completed')
    .sort((a, b) => (a.finishedAt ?? a.startedAt) - (b.finishedAt ?? b.startedAt));
  if (past.length === 0) return false;

  const events: XPEvent[] = [];
  for (const s of past) events.push(...computeSessionEvents(s, sessions, s.finishedAt ?? s.startedAt));
  const added = await storage.addXPEvents(events);
  const metIds = evaluateAchievements({ sessions, xpEvents: added, settings });
  await storage.addAchievements(
    metIds.map((id): AchievementState => ({ id, unlockedAt: Date.now() }))
  );
  return true;
}
