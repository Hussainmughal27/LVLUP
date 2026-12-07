/**
 * Level curve. Total XP needed to reach level n is 100 * (n - 1)^1.5
 * (level 2 = 100, level 3 = 283, level 5 = 800, level 10 = 2700).
 */
export const XP_PER_WORKOUT = 50;
export const XP_PER_PR = 30;
export const XP_PER_WEEK = 100;

export interface LevelInfo {
  level: number;
  title: string;
  totalXP: number;
  xpIntoLevel: number;
  xpForNextLevel: number; // size of the current level
  progress: number; // 0..1
}

export function xpToReachLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(100 * Math.pow(level - 1, 1.5));
}

const TITLES: { from: number; title: string }[] = [
  { from: 1, title: 'Rookie' },
  { from: 3, title: 'Rising Athlete' },
  { from: 6, title: 'Gym Regular' },
  { from: 10, title: 'Iron Hand' },
  { from: 15, title: 'Veteran' },
  { from: 20, title: 'Legend' },
];

export function titleForLevel(level: number): string {
  let title = TITLES[0].title;
  for (const t of TITLES) if (level >= t.from) title = t.title;
  return title;
}

export function levelFromXP(totalXP: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXP));
  let level = 1;
  while (xpToReachLevel(level + 1) <= xp && level < 200) level += 1;
  const floor = xpToReachLevel(level);
  const size = xpToReachLevel(level + 1) - floor;
  const into = xp - floor;
  return {
    level,
    title: titleForLevel(level),
    totalXP: xp,
    xpIntoLevel: into,
    xpForNextLevel: size,
    progress: size > 0 ? Math.min(1, into / size) : 0,
  };
}
