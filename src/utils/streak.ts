import { WeekdayKey, WorkoutSession } from '../types/fitness';

export type StreakStatus = 'new' | 'active' | 'paused' | 'broken' | 'sick';

export interface StreakInfo {
  /** Workouts in a row */
  current: number;
  best: number;
  status: StreakStatus;
  trainedToday: boolean;
}

interface StreakInput {
  startDate: string; // YYYY-MM-DD, first day of the programme
  sessions: Pick<WorkoutSession, 'status' | 'date'>[];
  sickDays: string[];
  template: Record<WeekdayKey, string>; // 'rest' marks a rest day
  today?: Date;
}

const WEEKDAYS: WeekdayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MAX_DAYS = 800;

function iso(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Rules:
 *  - a finished workout adds 1
 *  - rest days (like Friday) and sick days never hurt the streak
 *  - missing ONE training day pauses the streak (nothing is lost)
 *  - missing a SECOND training day in a row ends it
 */
export function computeStreak(input: StreakInput): StreakInfo {
  const today = input.today ?? new Date();
  const todayDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const done = new Set(input.sessions.filter((s) => s.status === 'completed').map((s) => s.date));
  // The streak starts on the programme start date, or on the first finished
  // workout if that came earlier (people often train before the start date).
  let startDate = input.startDate;
  for (const day of done) if (day < startDate) startDate = day;
  const [y, m, d] = startDate.split('-').map(Number);
  const sick = new Set(input.sickDays);

  let current = 0;
  let best = 0;
  let missRun = 0;
  const todayISO = iso(todayDate);

  if (y && m && d) {
    const day = new Date(y, m - 1, d);
    for (let i = 0; i < MAX_DAYS && day <= todayDate; i += 1) {
      const key = iso(day);
      if (done.has(key)) {
        current += 1;
        missRun = 0;
        if (current > best) best = current;
      } else if (key === todayISO) {
        break; // today is still open
      } else if (!sick.has(key) && input.template[WEEKDAYS[day.getDay()]] !== 'rest') {
        missRun += 1;
        if (missRun >= 2) {
          current = 0;
          missRun = 0;
        }
      }
      day.setDate(day.getDate() + 1);
    }
  }

  const trainedToday = done.has(todayISO);
  let status: StreakStatus;
  if (sick.has(todayISO) && !trainedToday) status = 'sick';
  else if (current === 0 && best === 0) status = 'new';
  else if (current === 0) status = 'broken';
  else if (missRun === 1 && !trainedToday) status = 'paused';
  else status = 'active';

  return { current, best, status, trainedToday };
}

export type FlameTier = 'none' | 'blue' | 'orange' | 'red';

/** Flame color by streak length: blue when it starts, orange as it builds, red when it is long. */
export function flameTier(days: number, lit = true): FlameTier {
  if (!lit || days <= 0) return 'none';
  if (days < 3) return 'blue';
  if (days < 14) return 'orange';
  return 'red';
}
