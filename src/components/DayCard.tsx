import React from 'react';
import { ChevronRight, Moon } from 'lucide-react';
import { t } from '../i18n';
import { WeekdayKey } from '../types/fitness';

interface DayCardProps {
    dayKey: WeekdayKey;
    sessionKey: string;
    exerciseCount: number;
    isToday: boolean;
    isSelected: boolean;
    onSelect: () => void;
}

export const DayCard: React.FC<DayCardProps> = ({
    dayKey,
    sessionKey,
    exerciseCount,
    isToday,
    isSelected,
    onSelect,
}) => {
    const isRest = sessionKey === 'rest';

    return (
        <button
            type="button"
            onClick={onSelect}
            className={`flex min-h-[60px] w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors ${isSelected
                    ? 'border-[#C6FF3D] bg-[#1E1E28]'
                    : 'border-[#272733] bg-[#16161D] active:bg-[#1E1E28]'
                }`}
        >
            <div className="flex items-center gap-3">
                <div
                    className={`flex h-10 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold uppercase ${isToday
                            ? 'bg-[#C6FF3D] text-[#0B0B0F]'
                            : 'bg-[#0B0B0F] text-[#8E8E9E]'
                        }`}
                >
                    {t(`days.${dayKey}`)}
                </div>

                <div>
                    <div className="flex items-center gap-2">
                        <span className="text-[15px] font-bold text-[#F2F2F5]">
                            {t(`sessions.${sessionKey}`)}
                        </span>
                        {isToday && (
                            <span className="rounded-full bg-[#C6FF3D]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C6FF3D]">
                                {t('nav.today')}
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-[#8E8E9E]">
                        {isRest
                            ? t('plan.restSummary')
                            : t('today.exerciseCount', { count: exerciseCount })}
                    </p>
                </div>
            </div>

            {isRest ? (
                <Moon className="h-4 w-4 shrink-0 text-[#8E8E9E]" />
            ) : (
                <ChevronRight
                    className={`h-5 w-5 shrink-0 transition-transform ${isSelected ? 'rotate-90 text-[#C6FF3D]' : 'text-[#8E8E9E]'
                        }`}
                />
            )}
        </button>
    );
};