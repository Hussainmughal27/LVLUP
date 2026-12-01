import React from 'react';
import { Dumbbell } from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { t } from '../i18n';
import { TabId } from '../types/fitness';

interface HeaderProps {
    activeTab: TabId;
    onSelectTab: (tab: TabId) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onSelectTab }) => {
    const isExercisesActive = activeTab === 'exercises';

    return (
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#272733] bg-[#0B0B0F]/95 px-4 py-3 backdrop-blur">
            <button
                type="button"
                onClick={() => onSelectTab('today')}
                className="flex min-h-[48px] flex-col items-start justify-center text-left"
            >
                <span className="text-lg font-black tracking-wider text-[#C6FF3D]">
                    {APP_CONFIG.name}
                </span>
                <span className="text-[11px] font-medium text-[#8E8E9E]">
                    {APP_CONFIG.tagline}
                </span>
            </button>

            <button
                type="button"
                onClick={() => onSelectTab(isExercisesActive ? 'today' : 'exercises')}
                className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${isExercisesActive
                        ? 'border-[#C6FF3D] bg-[#C6FF3D] text-[#0B0B0F]'
                        : 'border-[#272733] bg-[#16161D] text-[#F2F2F5] active:bg-[#1E1E28]'
                    }`}
            >
                <Dumbbell className="h-4 w-4" />
                <span>{t('nav.exercises')}</span>
            </button>
        </header>
    );
};