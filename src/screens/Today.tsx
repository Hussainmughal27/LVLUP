import React, { useRef } from 'react';
import { Calendar, Lock, Sparkles } from 'lucide-react';
import { ExerciseCard } from '../components/ExerciseCard';
import { t, tArray } from '../i18n';
import { Exercise, UserSettings } from '../types/fitness';
import {
    formatDisplayDate,
    formatShortDate,
    getExerciseById,
    getProgramProgress,
    getTodayWeekdayKey,
    PLAN,
} from '../utils/planHelpers';

interface TodayProps {
    settings: UserSettings;
    onUpdateStartDate: (newDate: string) => void;
    onSelectExercise: (exercise: Exercise) => void;
}

export const Today: React.FC<TodayProps> = ({
    settings,
    onUpdateStartDate,
    onSelectExercise,
}) => {
    const dateInputRef = useRef<HTMLInputElement>(null);
    const today = new Date();
    const weekdayKey = getTodayWeekdayKey(today);
    const sessionKey = PLAN.week_template[weekdayKey];
    const isRestDay = sessionKey === 'rest';

    const { weekNumber, isPreStart, currentBlock } = getProgramProgress(
        settings.startDate,
        today
    );

    const plannedExercises = !isRestDay ? PLAN.days[sessionKey] ?? [] : [];
    const restTips = tArray('today.restTips');
    const tipOfTheDay =
        restTips[today.getDate() % Math.max(restTips.length, 1)] ?? '';

    return (
        <div className="space-y-5 px-4 pt-4 pb-28">
            {/* Date & Program Status Card */}
            <section className="rounded-2xl border border-[#272733] bg-[#16161D] p-4">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#8E8E9E]">
                            {formatDisplayDate(today)}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                            <span className="text-lg font-extrabold text-[#F2F2F5]">
                                {isPreStart
                                    ? t('today.preStartLabel', {
                                        date: formatShortDate(settings.startDate),
                                    })
                                    : t('today.weekLabel', { week: weekNumber })}
                            </span>
                            <span className="rounded-lg bg-[#C6FF3D]/15 px-2.5 py-0.5 text-xs font-bold text-[#C6FF3D]">
                                {currentBlock.name}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => dateInputRef.current?.showPicker?.()}
                        className="relative flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#272733] bg-[#0B0B0F] px-3 text-xs font-semibold text-[#F2F2F5] active:bg-[#1E1E28]"
                    >
                        <Calendar className="h-4 w-4 text-[#C6FF3D]" />
                        <span>{t('today.editDate')}</span>
                        <input
                            ref={dateInputRef}
                            type="date"
                            aria-label={t('today.startDateLabel')}
                            value={settings.startDate}
                            onChange={(e) => {
                                if (e.target.value) onUpdateStartDate(e.target.value);
                            }}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        />
                    </button>
                </div>
            </section>

            {/* Workout Preview or Rest Card */}
            {isRestDay ? (
                <section className="rounded-2xl border border-[#272733] bg-[#16161D] p-5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C6FF3D]/15 px-3 py-1 text-xs font-bold text-[#C6FF3D]">
                        <Sparkles className="h-3.5 w-3.5" />
                        {t('today.restDayBadge')}
                    </span>
                    <h1 className="mt-3 text-2xl font-black text-[#F2F2F5]">
                        {t('today.restDayTitle')}
                    </h1>
                    <div className="mt-4 rounded-xl border border-[#272733] bg-[#0B0B0F] p-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
                            {t('today.restTipTitle')}
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#F2F2F5]">
                            {tipOfTheDay}
                        </p>
                    </div>
                </section>
            ) : (
                <section className="space-y-3.5">
                    <div className="flex items-end justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
                                {t('today.todaysSession')}
                            </p>
                            <h1 className="text-2xl font-black text-[#F2F2F5]">
                                {t(`sessions.${sessionKey}`)}
                            </h1>
                        </div>
                        <span className="text-xs font-semibold text-[#8E8E9E]">
                            {t('today.exerciseCount', { count: plannedExercises.length })}
                        </span>
                    </div>

                    <div className="space-y-2.5">
                        {plannedExercises.map((item, idx) => {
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

                    {/* Primary Action Button (Disabled for Phase 1) */}
                    <div className="pt-2">
                        <button
                            type="button"
                            disabled
                            className="flex min-h-[56px] w-full cursor-not-allowed flex-col items-center justify-center rounded-2xl bg-[#C6FF3D]/40 px-5 py-2.5 text-[#0B0B0F]"
                        >
                            <span className="flex items-center gap-2 text-base font-black tracking-wide">
                                <Lock className="h-4 w-4" />
                                {t('today.startWorkout')}
                            </span>
                            <span className="text-[11px] font-bold opacity-80">
                                {t('today.comingPhase2')}
                            </span>
                        </button>
                    </div>
                </section>
            )}
        </div>
    );
};