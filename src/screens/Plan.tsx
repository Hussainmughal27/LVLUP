import React, { useState } from 'react';
import { DayCard } from '../components/DayCard';
import { ExerciseCard } from '../components/ExerciseCard';
import { t } from '../i18n';
import { Exercise, UserSettings, WeekdayKey } from '../types/fitness';
import {
    getExerciseById,
    getProgramProgress,
    getTodayWeekdayKey,
    PLAN,
    WEEKDAY_ORDER,
} from '../utils/planHelpers';

interface PlanProps {
    settings: UserSettings;
    onSelectExercise: (exercise: Exercise) => void;
}

export const Plan: React.FC<PlanProps> = ({ settings, onSelectExercise }) => {
    const todayKey = getTodayWeekdayKey();
    const [selectedDay, setSelectedDay] = useState<WeekdayKey>(todayKey);
    const { currentBlock } = getProgramProgress(settings.startDate);

    const selectedSessionKey = PLAN.week_template[selectedDay];
    const selectedExercises =
        selectedSessionKey !== 'rest' ? PLAN.days[selectedSessionKey] ?? [] : [];

    return (
        <div className="space-y-6 px-4 pt-4 pb-28">
            <div>
                <h1 className="text-2xl font-black text-[#F2F2F5]">
                    {t('plan.title')}
                </h1>
                <p className="text-xs font-medium text-[#8E8E9E]">
                    {t('plan.subtitle')}
                </p>
            </div>

            {/* 3-Block Timeline */}
            <section className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
                    {t('plan.blocksTitle')}
                </h2>
                <div className="grid grid-cols-3 gap-2">
                    {PLAN.blocks.map((block) => {
                        const isCurrent = block.id === currentBlock.id;
                        return (
                            <div
                                key={block.id}
                                className={`rounded-2xl border p-3 ${isCurrent
                                        ? 'border-[#C6FF3D] bg-[#1E1E28]'
                                        : 'border-[#272733] bg-[#16161D]'
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-1">
                                    <span
                                        className={`text-xs font-extrabold ${isCurrent ? 'text-[#C6FF3D]' : 'text-[#F2F2F5]'
                                            }`}
                                    >
                                        {block.name}
                                    </span>
                                </div>
                                <p className="mt-1 text-[11px] font-medium text-[#8E8E9E]">
                                    {t('plan.weeksRange', {
                                        start: block.weeks[0],
                                        end: block.weeks[1],
                                    })}
                                </p>
                                {isCurrent && (
                                    <span className="mt-2 inline-block rounded-md bg-[#C6FF3D] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0B0B0F]">
                                        {t('plan.currentBadge')}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* 7-Day Weekly Split */}
            <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
                        {t('plan.weeklySplitTitle')}
                    </h2>
                    <span className="text-[11px] text-[#8E8E9E]">
                        {t('plan.tapDayHint')}
                    </span>
                </div>

                <div className="space-y-2">
                    {WEEKDAY_ORDER.map((dayKey) => {
                        const sessionKey = PLAN.week_template[dayKey];
                        const count =
                            sessionKey === 'rest' ? 0 : (PLAN.days[sessionKey] ?? []).length;

                        return (
                            <DayCard
                                key={dayKey}
                                dayKey={dayKey}
                                sessionKey={sessionKey}
                                exerciseCount={count}
                                isToday={dayKey === todayKey}
                                isSelected={dayKey === selectedDay}
                                onSelect={() => setSelectedDay(dayKey)}
                            />
                        );
                    })}
                </div>
            </section>

            {/* Selected Day Exercise List */}
            <section className="space-y-3 rounded-2xl border border-[#272733] bg-[#16161D]/60 p-3.5">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#F2F2F5]">
                        {t(`days.${selectedDay}`)} — {t(`sessions.${selectedSessionKey}`)}
                    </h3>
                    {selectedExercises.length > 0 && (
                        <span className="text-xs font-semibold text-[#C6FF3D]">
                            {t('today.exerciseCount', { count: selectedExercises.length })}
                        </span>
                    )}
                </div>

                {selectedSessionKey === 'rest' ? (
                    <p className="rounded-xl bg-[#0B0B0F] p-3.5 text-sm text-[#8E8E9E]">
                        {t('plan.restSummary')}
                    </p>
                ) : (
                    <div className="space-y-2">
                        {selectedExercises.map((item, idx) => {
                            const ex = getExerciseById(item.exerciseId);
                            if (!ex) return null;
                            return (
                                <ExerciseCard
                                    key={`${item.exerciseId}-${idx}`}
                                    exercise={ex}
                                    prescription={{ sets: item.sets, reps: item.reps }}
                                    onSelect={onSelectExercise}
                                />
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
};