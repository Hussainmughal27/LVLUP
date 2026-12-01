import React from 'react';
import { CalendarDays, Flame, TrendingUp } from 'lucide-react';
import { t } from '../i18n';
import { TabId } from '../types/fitness';

interface TabBarProps {
    activeTab: TabId;
    onSelectTab: (tab: TabId) => void;
}

const TABS: { id: Exclude<TabId, 'exercises'>; labelKey: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'today', labelKey: 'nav.today', Icon: Flame },
    { id: 'plan', labelKey: 'nav.plan', Icon: CalendarDays },
    { id: 'progress', labelKey: 'nav.progress', Icon: TrendingUp },
];

export const TabBar: React.FC<TabBarProps> = ({ activeTab, onSelectTab }) => {
    return (
        <nav
            aria-label="Primary Navigation"
            className="fixed bottom-0 left-1/2 z-30 w-full max-w-[390px] -translate-x-1/2 border-t border-[#272733] bg-[#16161D]/95 px-3 py-2 backdrop-blur"
        >
            <div className="grid grid-cols-3 gap-2">
                {TABS.map(({ id, labelKey, Icon }) => {
                    const isActive = activeTab === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            onClick={() => onSelectTab(id)}
                            className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl transition-colors ${isActive
                                    ? 'bg-[#C6FF3D] text-[#0B0B0F]'
                                    : 'text-[#8E8E9E] hover:text-[#F2F2F5] active:bg-[#1E1E28]'
                                }`}
                        >
                            <Icon className="h-5 w-5 stroke-[2.25]" />
                            <span className="text-xs font-bold tracking-wide">
                                {t(labelKey)}
                            </span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};