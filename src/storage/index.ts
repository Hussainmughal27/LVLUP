import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { APP_CONFIG } from '../config/app';
import {
  BackupPayload,
  SetLog,
  UserSettings,
  WorkoutSession,
} from '../types/fitness';

export interface StorageAdapter {
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;
  saveSession(session: WorkoutSession): Promise<void>;
  getSession(id: string): Promise<WorkoutSession | undefined>;
  deleteSession(id: string): Promise<void>;
  getInProgressSession(): Promise<WorkoutSession | undefined>;
  listSessions(limit?: number): Promise<WorkoutSession[]>;
  getLastPerformance(exerciseId: string): Promise<SetLog[] | null>;
  exportAll(): Promise<BackupPayload>;
  importAll(data: unknown): Promise<void>;
}

interface LvlupDB extends DBSchema {
  settings: {
    key: string;
    value: UserSettings;
  };
  sessions: {
    key: string;
    value: WorkoutSession;
    indexes: { 'by-date': string };
  };
}

const LEGACY_SETTINGS_KEY = 'lvlup_user_settings_v1';
const SETTINGS_RECORD_KEY = 'user_settings';
const DEFAULT_REST_SECONDS = 90;

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function getLocalDateISO(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getNextMondayISO(fromDate = new Date()): string {
  const date = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate()
  );
  const day = date.getDay();
  const daysUntilNextMonday = day === 1 ? 7 : (8 - day) % 7;
  date.setDate(date.getDate() + daysUntilNextMonday);
  return getLocalDateISO(date);
}

class IndexedDBAdapter implements StorageAdapter {
  private dbPromise: Promise<IDBPDatabase<LvlupDB>> | null = null;

  private getDB(): Promise<IDBPDatabase<LvlupDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<LvlupDB>(APP_CONFIG.dbName, 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('settings')) {
            db.createObjectStore('settings');
          }
          if (!db.objectStoreNames.contains('sessions')) {
            const store = db.createObjectStore('sessions', { keyPath: 'id' });
            store.createIndex('by-date', 'date');
          }
        },
      });
    }
    return this.dbPromise;
  }

  async getSettings(): Promise<UserSettings> {
    const db = await this.getDB();
    const existing = await db.get('settings', SETTINGS_RECORD_KEY);

    if (existing) {
      return {
        startDate: existing.startDate || getNextMondayISO(),
        locale: existing.locale ?? APP_CONFIG.defaultLocale,
        restSeconds:
          typeof existing.restSeconds === 'number'
            ? existing.restSeconds
            : DEFAULT_REST_SECONDS,
      };
    }

    // One-time migration from Phase 1 localStorage
    try {
      const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as Partial<UserSettings>;
        const migrated: UserSettings = {
          startDate: parsed.startDate || getNextMondayISO(),
          locale: parsed.locale ?? APP_CONFIG.defaultLocale,
          restSeconds:
            typeof parsed.restSeconds === 'number'
              ? parsed.restSeconds
              : DEFAULT_REST_SECONDS,
        };
        await db.put('settings', migrated, SETTINGS_RECORD_KEY);
        localStorage.removeItem(LEGACY_SETTINGS_KEY);
        return migrated;
      }
    } catch {
      // Ignore localStorage access errors
    }

    const defaults: UserSettings = {
      startDate: getNextMondayISO(),
      locale: APP_CONFIG.defaultLocale,
      restSeconds: DEFAULT_REST_SECONDS,
    };
    await db.put('settings', defaults, SETTINGS_RECORD_KEY);
    return defaults;
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    const db = await this.getDB();
    await db.put('settings', settings, SETTINGS_RECORD_KEY);
  }

  async saveSession(session: WorkoutSession): Promise<void> {
    const db = await this.getDB();
    await db.put('sessions', session);
  }

  async getSession(id: string): Promise<WorkoutSession | undefined> {
    const db = await this.getDB();
    return db.get('sessions', id);
  }

  async deleteSession(id: string): Promise<void> {
    const db = await this.getDB();
    await db.delete('sessions', id);
  }

  async getInProgressSession(): Promise<WorkoutSession | undefined> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const inProgress = all
      .filter((s) => s.status === 'in_progress')
      .sort((a, b) => b.startedAt - a.startedAt);
    return inProgress[0];
  }

  async listSessions(limit?: number): Promise<WorkoutSession[]> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const sorted = all.sort((a, b) => b.startedAt - a.startedAt);
    return typeof limit === 'number' ? sorted.slice(0, limit) : sorted;
  }

  async getLastPerformance(exerciseId: string): Promise<SetLog[] | null> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const completed = all
      .filter((s) => s.status === 'completed')
      .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

    for (const session of completed) {
      const entry = session.exercises.find((e) => e.exerciseId === exerciseId);
      if (entry && entry.sets.length > 0) {
        const doneSets = entry.sets.filter((s) => s.done);
        return doneSets.length > 0 ? doneSets : entry.sets;
      }
    }
    return null;
  }

  async exportAll(): Promise<BackupPayload> {
    const settings = await this.getSettings();
    const sessions = await this.listSessions();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      sessions,
    };
  }

  async importAll(data: unknown): Promise<void> {
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid backup object');
    }
    const candidate = data as Partial<BackupPayload>;
    if (
      candidate.version !== 1 ||
      !candidate.settings ||
      typeof candidate.settings.startDate !== 'string' ||
      !Array.isArray(candidate.sessions)
    ) {
      throw new Error('Invalid backup schema');
    }

    for (const s of candidate.sessions) {
      if (
        !s ||
        typeof s.id !== 'string' ||
        typeof s.date !== 'string' ||
        typeof s.sessionKey !== 'string' ||
        (s.status !== 'in_progress' && s.status !== 'completed') ||
        !Array.isArray(s.exercises)
      ) {
        throw new Error('Invalid session record in backup');
      }
    }

    const cleanSettings: UserSettings = {
      startDate: candidate.settings.startDate,
      locale: 'en',
      restSeconds:
        typeof candidate.settings.restSeconds === 'number'
          ? candidate.settings.restSeconds
          : DEFAULT_REST_SECONDS,
    };

    const db = await this.getDB();
    const tx = db.transaction(['settings', 'sessions'], 'readwrite');
    await tx.objectStore('settings').clear();
    await tx.objectStore('settings').put(cleanSettings, SETTINGS_RECORD_KEY);
    await tx.objectStore('sessions').clear();
    for (const session of candidate.sessions) {
      await tx.objectStore('sessions').put(session);
    }
    await tx.done;
  }
}

export const storage: StorageAdapter = new IndexedDBAdapter();