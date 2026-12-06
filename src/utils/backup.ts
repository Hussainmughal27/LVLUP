import { getLocalDateISO, storage } from '../storage';

/** Downloads all workouts and settings as one JSON file. */
export async function downloadBackup(): Promise<void> {
  const payload = await storage.exportAll();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lvlup-backup-${getLocalDateISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
