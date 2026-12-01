import { APP_CONFIG } from '../config/app';
import { UserSettings } from '../types/fitness';

export interface StorageAdapter {
    getSettings(): Promise<UserSettings>;
    saveSettings(settings: UserSettings): Promise<void>;
}

const SETTINGS_KEY = 'lvlup_user_settings_v1';

export function getNextMondayISO(fromDate = new Date()): string {
    const date = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
    const daysUntilNextMonday = day === 1 ? 7 : (8 - day) % 7;
    date.setDate(date.getDate() + daysUntilNextMonday);

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

class LocalStorageAdapter implements StorageAdapter {
    async getSettings(): Promise<UserSettings> {
        try {
            const raw = localStorage.getItem(SETTINGS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as Partial<UserSettings>;
                if (parsed.startDate) {
                    return {
                        startDate: parsed.startDate,
                        locale: parsed.locale ?? APP_CONFIG.defaultLocale,
                    };
                }
            }
        } catch {
            // Fallback to default settings if storage is unavailable or corrupted
        }

        const defaults: UserSettings = {
            startDate: getNextMondayISO(),
            locale: APP_CONFIG.defaultLocale,
        };
        await this.saveSettings(defaults);
        return defaults;
    }

    async saveSettings(settings: UserSettings): Promise<void> {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    }
}

// Swap this export for IndexedDBAdapter in Phase 2 without changing UI imports
export const storage: StorageAdapter = new LocalStorageAdapter();