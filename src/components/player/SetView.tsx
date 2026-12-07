import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Film,
  Check,
  Copy,
  Disc,
  History,
  Info,
  Trophy,
} from 'lucide-react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { PlateCalculatorSheet } from './PlateCalculatorSheet';
import { PlayerFooter } from './PlayerFooter';
import { Stepper } from './Stepper';
import { t } from '../../i18n';
import {
  Exercise,
  ExerciseBest,
  ExerciseLog,
  SetType,
  Tone,
  WeightUnit,
} from '../../types/fitness';
import { INPUT_LIMITS, pickInputRoast, pickZeroRoast } from '../../utils/messages';
import {
  fromDisplayWeight,
  getExerciseLoadType,
  isSetPR,
  toDisplayWeight,
  weightStep,
} from '../../utils/planHelpers';

const SET_TYPES: { type: SetType; short: string; labelKey: string }[] = [
  { type: 'working', short: '', labelKey: 'player.setTypeWorking' },
  { type: 'warmup', short: 'W', labelKey: 'player.setTypeWarmup' },
  { type: 'drop', short: 'D', labelKey: 'player.setTypeDrop' },
  { type: 'failure', short: 'F', labelKey: 'player.setTypeFailure' },
];

interface SetViewProps {
  name: string;
  exercise?: Exercise;
  log: ExerciseLog;
  activeSet: number;
  lastSummary: string | null;
  lastNote: string | null;
  best: ExerciseBest | null;
  tone: Tone;
  displayName: string;
  weightUnit: WeightUnit;
  onWeight: (kg: number) => void;
  onReps: (reps: number) => void;
  onSetType: (type: SetType) => void;
  onNote: (note: string) => void;
  onCopyPrevSet: () => void;
  onDone: () => void;
  onSelectSet: (index: number) => void;
  onOpenDetail: () => void;
  onOpenHistory: () => void;
  onSwap: () => void;
  onEditAll: () => void;
  clipCount: number;
  onRecord: () => void;
  onViewClips: () => void;
}

export const SetView: React.FC<SetViewProps> = ({
  name,
  exercise,
  log,
  activeSet,
  lastSummary,
  lastNote,
  best,
  tone,
  displayName,
  weightUnit,
  onWeight,
  onReps,
  onSetType,
  onNote,
  onCopyPrevSet,
  onDone,
  onSelectSet,
  onOpenDetail,
  onOpenHistory,
  onSwap,
  onEditAll,
  clipCount,
  onRecord,
  onViewClips,
}) => {
  const [roast, setRoast] = useState<string | null>(null);
  const [showPlates, setShowPlates] = useState(false);
  const loadType = log.loadType ?? getExerciseLoadType(exercise);
  const isTime = loadType === 'time';
  const showWeight =
    loadType === 'weight' || loadType === 'assist' || loadType === 'bodyweight';
  const showPlateCalc = loadType === 'weight' && exercise?.equipment === 'barbell';
  const set = log.sets[activeSet];
  const activeType: SetType = set.setType ?? 'working';
  const setIsPR = isSetPR({ ...set, done: true }, best, loadType);
  const prevSet = activeSet > 0 ? log.sets[activeSet - 1] : null;
  const canCopyPrev =
    !!prevSet &&
    !set.done &&
    (prevSet.weightKg !== set.weightKg || prevSet.reps !== set.reps);
  const frames = exercise?.media?.frames ?? [];
  const firstCue = exercise?.cues[0];
  const repKind = isTime ? 'seconds' : 'reps';

  const handleDone = () => {
    if (set.reps <= 0) {
      setRoast(pickZeroRoast(repKind, tone, displayName));
      return;
    }
    if (loadType === 'weight' && set.weightKg <= 0) {
      setRoast(pickZeroRoast('weight', tone, displayName));
      return;
    }
    onDone();
  };

  return (
    <>
      <div className="anim-page space-y-4 px-4 pt-4 pb-40">
        {/* Set dots */}
        <div className="flex items-center justify-center gap-2" role="tablist">
          {log.sets.map((s, i) => {
            const st = SET_TYPES.find((x) => x.type === (s.setType ?? 'working'));
            const pr = isSetPR(s, best, loadType);
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === activeSet}
                aria-label={t('player.setOf', { current: i + 1, total: log.sets.length })}
                onClick={() => onSelectSet(i)}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold ${
                  s.done
                    ? 'bg-accent text-accent-ink'
                    : i === activeSet
                      ? 'text-accent ring-2 ring-accent'
                      : 'bg-elevated text-muted'
                }`}
              >
                {s.done ? (
                  <Check className="h-4 w-4 stroke-[3]" />
                ) : (
                  st?.short || i + 1
                )}
                {pr && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-black">
                    ★
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            {frames.length > 0 && (
              <button
                type="button"
                onClick={onOpenDetail}
                aria-label={t('player.formCues')}
                className="h-[72px] w-[72px] shrink-0 rounded-xl border border-line"
              >
                <ExerciseAnimation variant="thumb" frames={frames} alt={name} />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold tracking-wider text-muted uppercase">
                  {t('player.setOf', { current: activeSet + 1, total: log.sets.length })}
                </p>
                {setIsPR && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-300 uppercase">
                    <Trophy className="h-3 w-3" />
                    {t('player.prBadge')}
                  </span>
                )}
              </div>
              <h1 className="text-xl leading-tight font-black">{name}</h1>
              <p className="mt-1 font-mono text-xs text-muted">
                {t('player.target', { reps: log.targetReps })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {SET_TYPES.map((st) => {
              const selected = activeType === st.type;
              return (
                <button
                  key={st.type}
                  type="button"
                  onClick={() => onSetType(st.type)}
                  className={`min-h-9 rounded-xl border text-[11px] font-extrabold ${
                    selected
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-line bg-bg text-muted active:bg-elevated'
                  }`}
                >
                  {t(st.labelKey)}
                </button>
              );
            })}
          </div>

          {showWeight && (
            <Stepper
              label={
                loadType === 'assist'
                  ? t('player.assistUnitLabel', { unit: weightUnit })
                  : loadType === 'bodyweight'
                    ? t('player.addedUnitLabel', { unit: weightUnit })
                    : t('player.weightUnitLabel', { unit: weightUnit })
              }
              value={toDisplayWeight(set.weightKg, weightUnit)}
              step={weightStep(weightUnit)}
              max={weightUnit === 'lbs' ? 1100 : INPUT_LIMITS.weight.max}
              unit={weightUnit}
              onChange={(v) => onWeight(fromDisplayWeight(v, weightUnit))}
              onAttemptedValue={(attempted) =>
                setRoast(
                  pickInputRoast('weight', attempted, tone, displayName, weightUnit)
                )
              }
            />
          )}
          <Stepper
            label={isTime ? t('player.secondsLabel') : t('player.repsLabel')}
            value={set.reps}
            step={isTime ? 5 : 1}
            max={INPUT_LIMITS[repKind].max}
            onChange={onReps}
            onAttemptedValue={(attempted) =>
              setRoast(
                attempted <= 0
                  ? pickZeroRoast(repKind, tone, displayName)
                  : pickInputRoast(repKind, attempted, tone, displayName)
              )
            }
          />

          {roast && (
            <div className="flex items-start gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-bold text-danger">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{roast}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted">
              {lastSummary
                ? t('player.lastTime', { summary: lastSummary })
                : t('player.firstTime')}
            </p>
            <div className="flex items-center gap-2">
              {showPlateCalc && (
                <button
                  type="button"
                  onClick={() => setShowPlates(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-2.5 py-1.5 text-xs font-bold text-ink active:bg-elevated"
                >
                  <Disc className="h-3.5 w-3.5 text-accent" />
                  {t('player.plateCalcBtn')}
                </button>
              )}
              {canCopyPrev && prevSet && (
                <button
                  type="button"
                  onClick={onCopyPrevSet}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-2.5 py-1.5 text-xs font-bold text-accent active:bg-elevated"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {t('player.copyPrevSet', { set: activeSet })}
                </button>
              )}
            </div>
          </div>
          <div className="pt-1">
            {lastNote && (
              <p className="mb-1.5 text-xs text-accent">
                {t('player.lastNote', { note: lastNote })}
              </p>
            )}
            <input
              type="text"
              maxLength={140}
              value={log.note ?? ''}
              placeholder={t('player.notePlaceholder')}
              onChange={(e) => onNote(e.target.value)}
              className="min-h-10 w-full rounded-2xl border border-line bg-bg px-3.5 text-xs text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          </div>
        </Card>

        {firstCue && (
          <button
            type="button"
            onClick={onOpenDetail}
            className="flex w-full items-start gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-left text-sm leading-snug"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{firstCue}</span>
          </button>
        )}

        <div className="grid grid-cols-3 gap-2">
          <Button variant="ghost" full onClick={onOpenHistory}>
            <History className="h-4 w-4" />
            {t('player.historyBtn')}
          </Button>
          <Button variant="ghost" full onClick={onSwap}>
            <ArrowLeftRight className="h-4 w-4" />
            {t('player.swapBtn')}
          </Button>
          <Button variant="ghost" full onClick={onRecord}>
            <Film className="h-4 w-4 text-accent" />
            Record
          </Button>
        </div>

        {clipCount > 0 && (
          <button
            type="button"
            onClick={onViewClips}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-accent/40 bg-accent/10 text-sm font-bold text-accent"
          >
            <Film className="h-4 w-4" />
            {clipCount} {clipCount === 1 ? 'clip' : 'clips'} saved for this exercise. View
          </button>
        )}

        <Button variant="ghost" full onClick={onEditAll}>
          {t('player.editAllSets')}
        </Button>
      </div>

      <PlayerFooter>
        <Button size="lg" full onClick={handleDone}>
          <Check className="h-5 w-5 stroke-[3]" />
          {set.done ? t('player.saveSet') : t('player.doneSet')}
        </Button>
      </PlayerFooter>

      <PlateCalculatorSheet
        open={showPlates}
        weightKg={set.weightKg}
        unit={weightUnit}
        onClose={() => setShowPlates(false)}
      />
    </>
  );
};
