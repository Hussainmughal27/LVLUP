import en from './en.json';

type Dictionary = typeof en;

const dictionaries: Record<string, Dictionary> = {
    en,
};

export function t(
    key: string,
    params?: Record<string, string | number>,
    locale = 'en'
): string {
    const dict = dictionaries[locale] ?? dictionaries.en;
    const parts = key.split('.');
    let current: unknown = dict;

    for (const part of parts) {
        if (current && typeof current === 'object' && part in current) {
            current = (current as Record<string, unknown>)[part];
        } else {
            return key;
        }
    }

    if (typeof current !== 'string') {
        return key;
    }

    if (!params) return current;

    return Object.entries(params).reduce(
        (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v)),
        current
    );
}

export function tArray(key: string, locale = 'en'): string[] {
    const dict = dictionaries[locale] ?? dictionaries.en;
    const parts = key.split('.');
    let current: unknown = dict;

    for (const part of parts) {
        if (current && typeof current === 'object' && part in current) {
            current = (current as Record<string, unknown>)[part];
        } else {
            return [];
        }
    }

    return Array.isArray(current) ? (current as string[]) : [];
}