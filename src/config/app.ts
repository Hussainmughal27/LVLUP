export const APP_CONFIG = {
    name: 'LVLUP',
    tagline: 'Lock in. Level up.',
    defaultLocale: 'en' as const,
    theme: {
        background: '#0B0B0F',
        surface: '#16161D',
        surfaceElevated: '#1E1E28',
        border: '#272733',
        accent: '#C6FF3D',
        accentText: '#0B0B0F',
        text: '#F2F2F5',
        textMuted: '#8E8E9E',
    },
    layout: {
        maxWidthPx: 390,
        minTapTargetPx: 48,
    },
} as const;

export type AppConfig = typeof APP_CONFIG;