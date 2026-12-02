import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, Info } from 'lucide-react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { PlayerFooter } from './PlayerFooter';
import { Stepper } from './Stepper';
import { t } from '../../i18n';
import { Exercise, ExerciseLog, Tone } from '../../types/fitness';
import { INPUT_LIMITS, pickInputRoast } from '../../utils/messages';
import { getExerciseLoadType } from '../../utils/planHelpers';

interface SetViewProps {
  name: string;
  exercise?: Exercise;
  log: ExerciseLog;
  activeSet: number;
  lastSummary: string | null;
  tone: Tone;
  displayName: string;
  onWeight: (kg: number) => void;
  onReps: (reps: number) => void;
  onCopyPrevSet: () => void;
  onDone: () => void;
  onSelectSet: (index: number) => void;
  onOpenDetail: () => void;
  onEditAll: () => void;
}

export const SetView: React.FC<SetViewProps> = ({
  name,
  exercise,
  log,
  activeSet,
  lastSummary,
  tone,
  displayName,
  onWeight,
  onReps,
  onCopyPrevSet,
  onDone,
  onSelectSet,
  onOpenDetail,
  onEditAll,
}) => {
  const [roast, setRoast] = useState<string | null>(null);
  const loadType = getExerciseLoadType(exercise);
  const isTime = loadType === 'time';
  const showWeight = loadType === 'weight' || loadType === 'assist';
  const set = log.sets[activeSet];
  const prevSet = activeSet > 0 ? log.sets[activeSet - 1] : null;
  const canCopyPrev =
    !!prevSet &&
    !set.done &&
    (prevSet.weightKg !== set.weightKg || prevSet.reps !== set.reps);
  const frames = exercise?.media?.frames ?? [];
  const firstCue = exercise?.cues[0];
  const repKind = isTime ? 'seconds' : 'reps';

  return (
    <>
      <div className="anim-page space-y-4 px-4 pt-4 pb-40">
        {/* Set dots */}
        <div className="flex items-center justify-center gap-2" role="tablist">
          {log.sets.map((s, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === activeSet}
              aria-label={t('player.setOf', { current: i + 1, total: log.sets.length })}
              onClick={() => onSelectSet(i)}
              className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold ${
                s.done
                  ? 'bg-accent text-accent-ink'
                  : i === activeSet
                    ? 'text-accent ring-2 ring-accent'
                    : 'bg-elevated text-muted'
              }`}
            >
              {s.done ? <Check className="h-4 w-4 stroke-[3]" /> : i + 1}
            </button>
          ))}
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
              <p className="text-xs font-bold tracking-wider text-muted uppercase">
                {t('player.setOf', { current: activeSet + 1, total: log.sets.length })}
              </p>
              <h1 className="text-xl leading-tight font-black">{name}</h1>
              <p className="mt-1 font-mono text-xs text-muted">
                {t('player.target', { reps: log.targetReps })}
              </p>
            </div>
          </div>

          {showWeight && (
            <Stepper
              label={
                loadType === 'assist'
                  ? t('player.assistLabel')
                  : t('player.weightLabel')
              }
              value={set.weightKg}
              step={2.5}
              max={INPUT_LIMITS.weight.max}
              unit="kg"
              onChange={onWeight}
              onAttemptedValue={(attempted) =>
                setRoast(pickInputRoast('weight', attempted, tone, displayName))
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
              setRoast(pickInputRoast(repKind, attempted, tone, displayName))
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

        <Button variant="ghost" full onClick={onEditAll}>
          {t('player.editAllSets')}
        </Button>
      </div>

      <PlayerFooter>
        <Button size="lg" full onClick={onDone}>
          <Check className="h-5 w-5 stroke-[3]" />
          {set.done ? t('player.saveSet') : t('player.doneSet')}
        </Button>
      </PlayerFooter>
    </>
  );
};
