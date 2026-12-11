import { BodyEntry } from '../types/fitness';

/** Adds an entry, replacing any entry for the same day. Oldest first. */
export function upsertBodyEntry(log: BodyEntry[], entry: BodyEntry): BodyEntry[] {
  return [...log.filter((e) => e.date !== entry.date), entry]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-730);
}

export function removeBodyEntry(log: BodyEntry[], date: string): BodyEntry[] {
  return log.filter((e) => e.date !== date);
}

/** Entries from the last `days` days (all of them when days is null). */
export function entriesInRange(log: BodyEntry[], days: number | null, today = new Date()): BodyEntry[] {
  if (days === null) return log;
  const from = new Date(today);
  from.setDate(from.getDate() - days);
  const iso = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
  return log.filter((e) => e.date >= iso);
}

/** Change from the first to the last entry in kg (null when there are fewer than two). */
export function weightChangeKg(entries: BodyEntry[]): number | null {
  if (entries.length < 2) return null;
  return Math.round((entries[entries.length - 1].weightKg - entries[0].weightKg) * 10) / 10;
}
