import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { Button } from '../ui/Button';
import { PlayerFooter } from './PlayerFooter';
import { t } from '../../i18n';
import { ExerciseLog, LoadType } from '../../types/fitness';

interface ExerciseCompleteProps {
  name: string;
  log: ExerciseLog;
  loadType: LoadType;
  message: string | null;
  nextName: string | null;
  nextFrames: string[];
  onNext: () => void;
  onEditAll: () => void;
}

function setLabel(loadType: LoadType, weightKg: number, reps: number): string {
  if (loadType === 'time') return `${reps}s`;
  if (loadType === 'bodyweight') return `${reps} reps`;
  return `${weightKg} kg × ${reps}`;
}

export const ExerciseComplete: React.FC<ExerciseCompleteProps> = ({
  name,
  log,
  loadType,
  message,
  nextName,
  nextFrames,
  onNext,
  onEditAll,
}) => (
  <>
    <div className="anim-page space-y-5 px-4 pt-8 pb-40">
      <div className="flex flex-col items-center text-center">
        <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-accent-ink">
          <CheckCircle2 className="h-9 w-9" />
        </span>
        <p className="mt-4 text-xs font-bold tracking-wider text-muted uppercase">
          {t('player.exerciseComplete')}
        </p>
        <h1 className="mt-1 text-2xl font-black">{name}</h1>
        {message && (
          <p className="mt-4 rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm leading-relaxed font-bold text-accent">
            {message}
          </p>
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {log.sets.map((s, i) => (
          <span
            key={i}
            className={`rounded-xl px-3 py-1.5 font-mono text-xs font-bold ${
              s.done ? 'bg-surface text-ink' : 'bg-bg text-muted line-through'
            }`}
          >
            {setLabel(loadType, s.weightKg, s.reps)}
          </span>
        ))}
      </div>

      {nextName && (
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
          {nextFrames.length > 0 && (
            <div className="h-14 w-14 shrink-0">
              <ExerciseAnimation variant="thumb" frames={nextFrames} alt={nextName} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wider text-muted uppercase">
              {t('player.nextUp')}
            </p>
            <p className="truncate text-sm font-extrabold">{nextName}</p>
          </div>
        </div>
      )}

      <Button variant="ghost" full onClick={onEditAll}>
        {t('player.editAllSets')}
      </Button>
    </div>

    <PlayerFooter>
      <Button size="lg" full onClick={onNext}>
        {nextName ? t('player.nextExerciseBtn') : t('player.finishWorkout')}
      </Button>
    </PlayerFooter>
  </>
);
