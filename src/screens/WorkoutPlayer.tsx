import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ExerciseAnimation } from '../components/ExerciseAnimation';
import { RestTimer } from '../components/RestTimer';
import { t } from '../i18n';
import { storage } from '../storage';
import { unlockAudio } from '../utils/sound';
import {
  Exercise,
  ExerciseLog,
  SetLog,
  WorkoutSession,
} from '../types/fitness';
import {
  getExerciseById,
  getExerciseLoadType,
  getWeightIncrementKg,
  parseRepTarget,
} from '../utils/planHelpers';

interface WorkoutPlayerProps {
  initialSession: WorkoutSession;
  restSeconds: number;
  onOpenExerciseDetail: (exercise: Exercise) => void;
  onCompleteSession: (completedSession: WorkoutSession) => void;
  onExitToToday: () => void;
  onStorageError: () => void;
}

export const WorkoutPlayer: React.FC<WorkoutPlayerProps> = ({
  initialSession,
  restSeconds,
  onOpenExerciseDetail,
  onCompleteSession,
  onExitToToday,
  onStorageError,
}) => {
  const [session, setSession] = useState<WorkoutSession>(initialSession);
  const [currentIdx, setCurrentIdx] = useState<number>(() => {
    const firstIncomplete = initialSession.exercises.findIndex((ex) =>
      ex.sets.some((s) => !s.done)
    );
    return firstIncomplete >= 0 ? firstIncomplete : 0;
  });
  const [lastPerfMap, setLastPerfMap] = useState<
    Record<string, SetLog[] | null>
  >({});
  const [timerEndAt, setTimerEndAt] = useState<number | null>(null);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [editingWeightRow, setEditingWeightRow] = useState<number | null>(null);
  const [weightDraft, setWeightDraft] = useState<string>('');

  const saveTimeoutRef = useRef<number | null>(null);
  // true once the player is closed on purpose (finish / discard / save & exit)
  const closedRef = useRef(false);
  const latestSessionRef = useRef<WorkoutSession>(initialSession);
  latestSessionRef.current = session;

  const dismissTimer = useCallback(() => setTimerEndAt(null), []);
  const adjustTimer = useCallback(
    (delta: number) =>
      setTimerEndAt((prev) => (prev ? prev + delta * 1000 : null)),
    []
  );

  // Load last performance for all exercises in session
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const entries = await Promise.all(
          initialSession.exercises.map(async (ex) => {
            const perf = await storage.getLastPerformance(ex.exerciseId);
            return [ex.exerciseId, perf] as const;
          })
        );
        if (active) {
          setLastPerfMap(Object.fromEntries(entries));
        }
      } catch {
        onStorageError();
      }
    })();
    return () => {
      active = false;
    };
  }, [initialSession.exercises, onStorageError]);

  // Wake lock while player is open
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    let released = false;

    const requestLock = async () => {
      try {
        if ('wakeLock' in navigator && !released) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Fail silently if unsupported or battery-restricted
      }
    };

    void requestLock();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      void wakeLock?.release().catch(() => {});
    };
  }, []);

  // Debounced autosave (~300ms)
  const scheduleAutosave = useCallback(
    (nextSession: WorkoutSession) => {
      if (saveTimeoutRef.current) {
        window.clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = window.setTimeout(() => {
        saveTimeoutRef.current = null;
        storage.saveSession(nextSession).catch(() => {
          onStorageError();
        });
      }, 300);
    },
    [onStorageError]
  );

  // If the player is torn down mid-debounce (e.g. phone back button),
  // write the latest state instead of losing the last change.
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        window.clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
        if (!closedRef.current) {
          void storage.saveSession(latestSessionRef.current).catch(() => {});
        }
      }
    };
  }, []);

  const currentExerciseLog: ExerciseLog = session.exercises[currentIdx];
  const exerciseMeta = getExerciseById(currentExerciseLog.exerciseId);
  const loadType = getExerciseLoadType(exerciseMeta);
  const isTime = loadType === 'time';
  const isAssist = loadType === 'assist';
  const showWeight = loadType === 'weight' || loadType === 'assist';

  const lastSets = lastPerfMap[currentExerciseLog.exerciseId] ?? null;
  const parsedTarget = parseRepTarget(currentExerciseLog.targetReps);

  // Progression hint calculation
  let progressionHint: string | null = null;
  if (lastSets && lastSets.length > 0) {
    const allReachedTop = lastSets.every((s) => s.reps >= parsedTarget.max);
    if (allReachedTop) {
      if (loadType === 'weight' && exerciseMeta) {
        const inc = getWeightIncrementKg(exerciseMeta.muscle);
        progressionHint = t('player.hintAddWeight', { amount: inc });
      } else if (loadType === 'assist') {
        progressionHint = t('player.hintLessAssist');
      }
    }
  }

  const updateCurrentExerciseSets = (
    updater: (sets: SetLog[]) => SetLog[]
  ) => {
    setSession((prev) => {
      const updatedExercises = prev.exercises.map((ex, i) =>
        i === currentIdx ? { ...ex, sets: updater(ex.sets) } : ex
      );
      const next: WorkoutSession = { ...prev, exercises: updatedExercises };
      scheduleAutosave(next);
      return next;
    });
  };

  const handleAdjustWeight = (setIdx: number, delta: number) => {
    unlockAudio();
    updateCurrentExerciseSets((sets) =>
      sets.map((s, i) =>
        i === setIdx
          ? { ...s, weightKg: Math.max(0, Math.round((s.weightKg + delta) * 10) / 10) }
          : s
      )
    );
  };

  const commitWeightDraft = (setIdx: number) => {
    const parsed = parseFloat(weightDraft);
    const clean = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 10) / 10 : 0;
    updateCurrentExerciseSets((sets) =>
      sets.map((s, i) => (i === setIdx ? { ...s, weightKg: clean } : s))
    );
    setEditingWeightRow(null);
  };

  const handleAdjustReps = (setIdx: number, delta: number) => {
    unlockAudio();
    updateCurrentExerciseSets((sets) =>
      sets.map((s, i) =>
        i === setIdx ? { ...s, reps: Math.max(0, s.reps + delta) } : s
      )
    );
  };

  const handleToggleSetDone = (setIdx: number) => {
    unlockAudio();
    const targetSet = currentExerciseLog.sets[setIdx];
    const nextDone = !targetSet.done;

    updateCurrentExerciseSets((sets) =>
      sets.map((s, i) => (i === setIdx ? { ...s, done: nextDone } : s))
    );

    const isFinalExercise = currentIdx === session.exercises.length - 1;
    const isFinalSet = setIdx === currentExerciseLog.sets.length - 1;

    if (nextDone && !(isFinalExercise && isFinalSet)) {
      setTimerEndAt(Date.now() + restSeconds * 1000);
    }
  };

  const handleAddSet = () => {
    unlockAudio();
    updateCurrentExerciseSets((sets) => {
      const nextIndex = sets.length;
      const fromLast =
        lastSets?.[nextIndex] ?? lastSets?.[lastSets.length - 1];
      const fallback = sets[sets.length - 1];
      const newSet: SetLog = {
        weightKg: fromLast?.weightKg ?? fallback?.weightKg ?? 0,
        reps: fromLast?.reps ?? fallback?.reps ?? parsedTarget.min,
        done: false,
      };
      return [...sets, newSet];
    });
  };

  const handleRemoveLastSet = () => {
    unlockAudio();
    if (currentExerciseLog.sets.length <= 1) return;
    updateCurrentExerciseSets((sets) => sets.slice(0, -1));
  };

  const handleSaveAndExit = async () => {
    closedRef.current = true;
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    try {
      await storage.saveSession(latestSessionRef.current);
    } catch {
      onStorageError();
    }
    onExitToToday();
  };

  const handleDiscardSession = async () => {
    closedRef.current = true;
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    try {
      await storage.deleteSession(session.id);
    } catch {
      onStorageError();
    }
    onExitToToday();
  };

  const remainingUndoneCount = session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => !s.done).length,
    0
  );

  const finalizeWorkout = async () => {
    closedRef.current = true;
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    setTimerEndAt(null);
    const completed: WorkoutSession = {
      ...latestSessionRef.current,
      status: 'completed',
      finishedAt: Date.now(),
    };
    try {
      await storage.saveSession(completed);
    } catch {
      onStorageError();
    }
    onCompleteSession(completed);
  };

  const handleFinishClick = () => {
    unlockAudio();
    if (remainingUndoneCount > 0) {
      setShowFinishConfirm(true);
    } else {
      void finalizeWorkout();
    }
  };

  const formatLastTimeSummary = (sets: SetLog[]): string => {
    if (loadType === 'time') {
      return sets.map((s) => `${s.reps}s`).join(', ');
    }
    if (loadType === 'bodyweight') {
      return sets.map((s) => `${s.reps}`).join(', ');
    }
    const primaryWeight = sets[0]?.weightKg ?? 0;
    const allSameWeight = sets.every((s) => s.weightKg === primaryWeight);
    if (allSameWeight) {
      return `${primaryWeight} kg × ${sets.map((s) => s.reps).join(', ')}`;
    }
    return sets.map((s) => `${s.weightKg}×${s.reps}`).join(', ');
  };

  const progressPct = Math.round(
    ((currentIdx + 1) / session.exercises.length) * 100
  );
  const isLastExercise = currentIdx === session.exercises.length - 1;
  const repStep = isTime ? 5 : 1;

  return (
    <div
      className="flex min-h-dvh flex-col bg-[#0B0B0F] text-[#F2F2F5]"
      onPointerDown={unlockAudio}
    >
      {/* Top Player Bar */}
      <header className="sticky top-0 z-20 border-b border-[#272733] bg-[#0B0B0F]/95 px-4 pt-3 pb-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowExitDialog(true)}
            aria-label={t('player.exitTitle')}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#272733] bg-[#16161D] text-[#F2F2F5] active:bg-[#1E1E28]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#C6FF3D]">
              {t(`sessions.${session.sessionKey}`)}
            </p>
            <p className="text-xs font-semibold text-[#8E8E9E]">
              {t('player.exerciseProgress', {
                current: currentIdx + 1,
                total: session.exercises.length,
              })}
            </p>
          </div>

          <div className="w-12" />
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#16161D]">
          <div
            className="h-full rounded-full bg-[#C6FF3D] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Main Exercise Body */}
      <div className="flex-1 space-y-4 px-4 pt-4 pb-36">
        {/* Exercise Title, Muscle Badge & Cues Button */}
        <section className="rounded-2xl border border-[#272733] bg-[#16161D] p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              {exerciseMeta?.media && (
                <button
                  type="button"
                  onClick={() => onOpenExerciseDetail(exerciseMeta)}
                  aria-label={t('player.cuesBtn')}
                  className="h-[72px] w-[72px] shrink-0 rounded-xl border border-[#272733] active:opacity-80"
                >
                  <ExerciseAnimation
                    variant="thumb"
                    frames={exerciseMeta.media.frames}
                    alt={exerciseMeta.name}
                  />
                </button>
              )}
              <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {exerciseMeta && (
                  <span className="rounded-lg bg-[#C6FF3D]/15 px-2.5 py-0.5 text-xs font-bold text-[#C6FF3D]">
                    {t(`muscles.${exerciseMeta.muscle}`)}
                  </span>
                )}
                <span className="rounded-lg bg-[#0B0B0F] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#8E8E9E]">
                  {currentExerciseLog.targetSets} × {currentExerciseLog.targetReps}
                </span>
              </div>

              <h1 className="mt-2 text-xl font-black leading-tight text-[#F2F2F5]">
                {exerciseMeta?.name ?? currentExerciseLog.exerciseId}
              </h1>
              </div>
            </div>

            {exerciseMeta && (
              <button
                type="button"
                onClick={() => onOpenExerciseDetail(exerciseMeta)}
                className="flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-[#272733] bg-[#0B0B0F] px-3 text-xs font-bold text-[#F2F2F5] active:bg-[#1E1E28]"
              >
                <Info className="h-4 w-4 text-[#C6FF3D]" />
                <span>{t('player.cuesBtn')}</span>
              </button>
            )}
          </div>

          {/* Last Time & Progression Hint */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#272733] pt-3 text-xs">
            <span className="font-medium text-[#8E8E9E]">
              {lastSets && lastSets.length > 0
                ? t('player.lastTime', {
                    summary: formatLastTimeSummary(lastSets),
                  })
                : t('player.firstTime')}
            </span>

            {progressionHint && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#C6FF3D] px-2 py-0.5 text-[11px] font-extrabold text-[#0B0B0F]">
                <Sparkles className="h-3 w-3" />
                {progressionHint}
              </span>
            )}
          </div>
        </section>

        {/* Set Rows */}
        <section className="space-y-2.5">
          {currentExerciseLog.sets.map((set, idx) => (
            <div
              key={idx}
              className={`rounded-2xl border p-3 transition-colors ${
                set.done
                  ? 'border-[#C6FF3D]/60 bg-[#1E1E28]'
                  : 'border-[#272733] bg-[#16161D]'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#8E8E9E]">
                  {t('player.colSet')} {idx + 1}
                </span>
                {showWeight && (
                  <span className="text-[11px] font-semibold text-[#8E8E9E]">
                    {isAssist ? t('player.colAssist') : t('player.colWeight')}
                  </span>
                )}
                <span className="text-[11px] font-semibold text-[#8E8E9E]">
                  {isTime ? t('player.colSeconds') : t('player.colReps')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Weight Stepper (hidden for bodyweight & time) */}
                {showWeight && (
                  <div className="flex flex-1 items-center justify-between rounded-xl border border-[#272733] bg-[#0B0B0F] p-1">
                    <button
                      type="button"
                      onClick={() => handleAdjustWeight(idx, -2.5)}
                      aria-label="Decrease weight"
                      className="flex h-11 w-10 items-center justify-center rounded-lg text-[#F2F2F5] active:bg-[#1E1E28]"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    {editingWeightRow === idx ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        autoFocus
                        value={weightDraft}
                        onChange={(e) => setWeightDraft(e.target.value)}
                        onBlur={() => commitWeightDraft(idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitWeightDraft(idx);
                        }}
                        className="w-14 bg-transparent text-center font-mono text-sm font-extrabold text-[#C6FF3D] focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingWeightRow(idx);
                          setWeightDraft(String(set.weightKg));
                        }}
                        className="min-h-[44px] min-w-[44px] font-mono text-sm font-extrabold text-[#F2F2F5]"
                      >
                        {set.weightKg}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleAdjustWeight(idx, 2.5)}
                      aria-label="Increase weight"
                      className="flex h-11 w-10 items-center justify-center rounded-lg text-[#F2F2F5] active:bg-[#1E1E28]"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {/* Reps / Seconds Stepper */}
                <div className="flex flex-1 items-center justify-between rounded-xl border border-[#272733] bg-[#0B0B0F] p-1">
                  <button
                    type="button"
                    onClick={() => handleAdjustReps(idx, -repStep)}
                    aria-label="Decrease reps"
                    className="flex h-11 w-10 items-center justify-center rounded-lg text-[#F2F2F5] active:bg-[#1E1E28]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <span className="font-mono text-sm font-extrabold text-[#F2F2F5]">
                    {set.reps}
                    {isTime ? 's' : ''}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleAdjustReps(idx, repStep)}
                    aria-label="Increase reps"
                    className="flex h-11 w-10 items-center justify-center rounded-lg text-[#F2F2F5] active:bg-[#1E1E28]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Big Done Toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleSetDone(idx)}
                  aria-label={t('player.colDone')}
                  className={`flex h-13 w-14 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    set.done
                      ? 'border-[#C6FF3D] bg-[#C6FF3D] text-[#0B0B0F]'
                      : 'border-[#272733] bg-[#0B0B0F] text-[#8E8E9E] active:bg-[#1E1E28]'
                  }`}
                >
                  <Check className="h-6 w-6 stroke-[2.75]" />
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* Add / Remove Set Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleAddSet}
            className="min-h-[48px] rounded-2xl border border-[#272733] bg-[#16161D] px-3 text-xs font-bold text-[#F2F2F5] active:bg-[#1E1E28]"
          >
            {t('player.addSet')}
          </button>

          <button
            type="button"
            onClick={handleRemoveLastSet}
            disabled={currentExerciseLog.sets.length <= 1}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-[#272733] bg-[#16161D] px-3 text-xs font-bold text-[#8E8E9E] disabled:opacity-40 active:bg-[#1E1E28]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t('player.removeLastSet')}</span>
          </button>
        </div>
      </div>

      {/* Bottom Exercise Navigation Bar */}
      <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-[390px] -translate-x-1/2 border-t border-[#272733] bg-[#16161D]/95 px-4 py-3 backdrop-blur">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => {
              setEditingWeightRow(null);
              setCurrentIdx((i) => Math.max(0, i - 1));
            }}
            className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border border-[#272733] bg-[#0B0B0F] text-sm font-bold text-[#F2F2F5] disabled:opacity-40 active:bg-[#1E1E28]"
          >
            <ChevronLeft className="h-5 w-5" />
            <span>{t('player.prevExercise')}</span>
          </button>

          {isLastExercise ? (
            <button
              type="button"
              onClick={handleFinishClick}
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl bg-[#C6FF3D] text-sm font-black text-[#0B0B0F] active:opacity-90"
            >
              <Check className="h-5 w-5 stroke-[2.75]" />
              <span>{t('player.finishWorkout')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditingWeightRow(null);
                setCurrentIdx((i) =>
                  Math.min(session.exercises.length - 1, i + 1)
                );
              }}
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl bg-[#C6FF3D] text-sm font-black text-[#0B0B0F] active:opacity-90"
            >
              <span>{t('player.nextExercise')}</span>
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      </footer>
<RestTimer
  endAt={timerEndAt}
  onAdjustSeconds={adjustTimer}
  onDismiss={dismissTimer}
/>

      {/* Exit Confirmation Dialog */}
      {showExitDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setShowExitDialog(false)}
        >
          <div
            className="w-full max-w-[350px] rounded-3xl border border-[#272733] bg-[#16161D] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black text-[#F2F2F5]">
              {t('player.exitTitle')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8E8E9E]">
              {t('player.exitBody')}
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={handleSaveAndExit}
                className="min-h-[48px] w-full rounded-2xl bg-[#C6FF3D] text-sm font-black text-[#0B0B0F]"
              >
                {t('player.saveAndExit')}
              </button>
              <button
                type="button"
                onClick={handleDiscardSession}
                className="min-h-[48px] w-full rounded-2xl border border-red-500/40 bg-red-500/10 text-sm font-bold text-red-400"
              >
                {t('player.discardSession')}
              </button>
              <button
                type="button"
                onClick={() => setShowExitDialog(false)}
                className="min-h-[48px] w-full rounded-2xl border border-[#272733] bg-[#0B0B0F] text-sm font-bold text-[#F2F2F5]"
              >
                {t('player.cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incomplete Sets Finish Confirmation Dialog */}
      {showFinishConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setShowFinishConfirm(false)}
        >
          <div
            className="w-full max-w-[350px] rounded-3xl border border-[#272733] bg-[#16161D] p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black text-[#F2F2F5]">
              {t('player.finishWorkout')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#8E8E9E]">
              {t('player.incompleteConfirm', {
                remaining: remainingUndoneCount,
              })}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowFinishConfirm(false)}
                className="min-h-[48px] rounded-2xl border border-[#272733] bg-[#0B0B0F] text-sm font-bold text-[#F2F2F5]"
              >
                {t('player.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowFinishConfirm(false);
                  void finalizeWorkout();
                }}
                className="min-h-[48px] rounded-2xl bg-[#C6FF3D] text-sm font-black text-[#0B0B0F]"
              >
                {t('player.finishWorkout')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};