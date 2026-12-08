import React, { useState } from 'react';
import { DayCard } from '../components/DayCard';
import { ExerciseCard } from '../components/ExerciseCard';
import { Card, SectionTitle } from '../components/ui/Card';
import { t } from '../i18n';
import { RoutineBuilder } from '../components/RoutineBuilder';
import { Exercise, MuscleGroup, Program, UserSettings, WeekdayKey } from '../types/fitness';
import {
  getBlockDays,
  getExerciseById,
  getProgramProgress,
  getTodayWeekdayKey,
  PLAN,
  sessionLabel,
  WEEKDAY_ORDER,
} from '../utils/planHelpers';

interface PlanProps {
  settings: UserSettings;
  onSelectExercise: (exercise: Exercise) => void;
  /** Inside the Workout tab: no page title or outer padding. */
  embedded?: boolean;
  /** Saves an edited program. */
  onUpdateProgram?: (program: Program) => void;
  /** Opens the place where a new program can be built. */
  onChangeProgram?: () => void;
}

const MUSCLES: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
];
const BAR_MAX = 25; // a full bar = 25 sets a week

export const Plan: React.FC<PlanProps> = ({
  settings,
  onSelectExercise,
  embedded = false,
  onUpdateProgram,
  onChangeProgram,
}) => {
  const [editing, setEditing] = useState(false);
  const todayKey = getTodayWeekdayKey();
  const { currentBlock, weekNumber, isPreStart } = getProgramProgress(settings.startDate);
  const [blockId, setBlockId] = useState(currentBlock.id);
  const [selectedDay, setSelectedDay] = useState<WeekdayKey>(todayKey);

  const block = PLAN.blocks.find((b) => b.id === blockId) ?? currentBlock;
  const days = getBlockDays(block);
  const selectedSession = PLAN.week_template[selectedDay];
  const selectedItems = selectedSession !== 'rest' ? (days[selectedSession] ?? []) : [];

  // Sets per muscle in one week of this block
  const weeklySets = new Map<MuscleGroup, number>();
  for (const key of WEEKDAY_ORDER) {
    const session = PLAN.week_template[key];
    if (session === 'rest') continue;
    for (const item of days[session] ?? []) {
      const muscle = getExerciseById(item.exerciseId)?.muscle;
      if (muscle) weeklySets.set(muscle, (weeklySets.get(muscle) ?? 0) + item.sets);
    }
  }

  return (
    <div className={embedded ? 'space-y-6' : 'space-y-6 px-4 pt-6 pb-28'}>
      {!embedded && (
        <div>
          <h1 className="text-2xl font-black">{t('plan.title')}</h1>
          <p className="text-xs font-medium text-muted">{t('plan.subtitle')}</p>
        </div>
      )}

      {/* Which program this is */}
      <Card className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-wider text-muted uppercase">My program</p>
          <p className="truncate text-base font-black">
            {settings.program ? settings.program.name : 'Built-in program'}
          </p>
        </div>
        {onChangeProgram && (
          <button
            type="button"
            onClick={onChangeProgram}
            className="min-h-10 shrink-0 rounded-xl border border-line bg-bg px-3 text-xs font-extrabold active:bg-elevated"
          >
            Change
          </button>
        )}
      </Card>

      {/* Blocks */}
      <section className="space-y-2.5">
        <SectionTitle>{t('plan.blocksTitle')}</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {PLAN.blocks.map((b) => {
            const selected = b.id === block.id;
            const isCurrent = !isPreStart && b.id === currentBlock.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setBlockId(b.id)}
                className={`rounded-2xl border p-3 text-left ${
                  selected ? 'border-accent bg-elevated' : 'border-line bg-surface active:bg-elevated'
                }`}
              >
                <span className={`block text-xs font-extrabold ${selected ? 'text-accent' : ''}`}>
                  {b.name}
                </span>
                <span className="mt-1 block text-[11px] font-medium text-muted">
                  {t('plan.weeksRange', { start: b.weeks[0], end: b.weeks[1] })}
                </span>
                {isCurrent && (
                  <span className="mt-2 inline-block rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-extrabold text-accent-ink">
                    {t('plan.currentBadge')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <Card className="space-y-2">
          <p className="text-sm leading-relaxed">{block.focus ?? t(`plan.focus.${block.id}`)}</p>
          <p className="text-xs leading-relaxed text-muted">
            {t('plan.deloadNote', { week: block.weeks[1] })}
          </p>
          {!isPreStart && block.id === currentBlock.id && (
            <p className="text-xs font-bold text-accent">
              {t('plan.youAreHere', { week: weekNumber })}
            </p>
          )}
        </Card>
      </section>

      {/* Weekly split */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <SectionTitle>{t('plan.weeklySplitTitle')}</SectionTitle>
          <span className="text-[11px] text-muted">{t('plan.tapDayHint')}</span>
        </div>
        <div className="space-y-2">
          {WEEKDAY_ORDER.map((dayKey) => {
            const sessionKey = PLAN.week_template[dayKey];
            const count = sessionKey === 'rest' ? 0 : (days[sessionKey] ?? []).length;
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

      {/* Selected day */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold">
            {t(`days.${selectedDay}`)} — {selectedSession === 'rest' ? t('sessions.rest') : sessionLabel(selectedSession)}
          </h3>
          {selectedItems.length > 0 && (
            <span className="text-xs font-semibold text-accent">
              {t('today.exerciseCount', { count: selectedItems.length })}
            </span>
          )}
        </div>
        {settings.program && selectedSession !== 'rest' && onUpdateProgram && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="min-h-10 w-full rounded-xl border border-line bg-bg text-xs font-extrabold active:bg-elevated"
          >
            Edit this workout: add, remove or change exercises
          </button>
        )}
        {selectedSession === 'rest' ? (
          <p className="rounded-2xl bg-bg p-3.5 text-sm text-muted">{t('plan.restSummary')}</p>
        ) : (
          <div className="space-y-2">
            {selectedItems.map((item, idx) => {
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
      </Card>

      {/* Weekly volume */}
      <section className="space-y-2.5">
        <SectionTitle>{t('plan.weeklySets')}</SectionTitle>
        <Card className="space-y-2.5">
          {MUSCLES.filter((m) => weeklySets.has(m)).map((m) => {
            const sets = weeklySets.get(m) ?? 0;
            return (
              <div key={m} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-xs font-bold">{t(`muscles.${m}`)}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.min(100, (sets / BAR_MAX) * 100)}%` }}
                  />
                </div>
                <span className="w-6 shrink-0 text-right font-mono text-xs font-bold">{sets}</span>
              </div>
            );
          })}
        </Card>
      </section>

      {editing && settings.program && onUpdateProgram && (() => {
        const program = settings.program;
        const dayIndex = Number(selectedSession.replace('day', '')) - 1;
        const day = program.days[dayIndex];
        if (!day) return null;
        return (
          <RoutineBuilder
            initial={{
              id: 'edit-day',
              name: day.name,
              level: 'Beginner',
              daysPerWeek: '1',
              goal: program.name,
              description: '',
              days: [{ name: 'Workout', exercises: day.exercises }],
            }}
            title="Edit workout"
            saveLabel="Save changes"
            hideStart
            unavailable={settings.unavailableExercises}
            onSave={(routine) => {
              const days = program.days.map((d, i) =>
                i === dayIndex ? { name: routine.name, exercises: routine.days[0].exercises } : d
              );
              onUpdateProgram({ ...program, days });
              setEditing(false);
            }}
            onStartNow={() => setEditing(false)}
            onClose={() => setEditing(false)}
          />
        );
      })()}
    </div>
  );
};
