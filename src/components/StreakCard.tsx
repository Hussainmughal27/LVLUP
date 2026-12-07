import React from 'react';
import { Flame } from 'lucide-react';
import { Card } from './ui/Card';
import { t } from '../i18n';
import { StreakInfo } from '../utils/streak';

interface StreakCardProps {
  streak: StreakInfo;
  onSick: () => void;
  onUndoSick: () => void;
}

/** Half-width card, sits next to the level card on Home. */
export const StreakCard: React.FC<StreakCardProps> = ({ streak, onSick, onUndoSick }) => {
  const lit = streak.current > 0 && streak.status !== 'broken';
  const statusKey =
    streak.status === 'active' && streak.trainedToday ? 'doneToday' : streak.status;

  return (
    <Card className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
            lit ? 'bg-accent text-accent-ink' : 'bg-elevated text-muted'
          }`}
        >
          <Flame className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-2xl leading-none font-black">{streak.current}</p>
          <p className="mt-1 text-[10px] leading-tight font-bold text-muted">
            {streak.best > 0 ? t('streak.best', { count: streak.best }) : t('streak.short')}
          </p>
        </div>
      </div>

      <p className="text-[11px] leading-snug font-semibold text-muted">
        {t(`streak.status.${statusKey}`)}
      </p>

      {streak.status === 'sick' ? (
        <button
          type="button"
          onClick={onUndoSick}
          className="min-h-9 w-full rounded-xl border border-line bg-bg text-[11px] font-bold text-muted"
        >
          {t('streak.undoSick')}
        </button>
      ) : (
        !streak.trainedToday && (
          <button
            type="button"
            onClick={onSick}
            className="min-h-9 w-full rounded-xl border border-line bg-bg text-[11px] font-bold text-muted active:bg-elevated"
          >
            {t('streak.sickButton')}
          </button>
        )
      )}
    </Card>
  );
};
