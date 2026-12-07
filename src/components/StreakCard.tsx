import React from 'react';
import { Card } from './ui/Card';
import { Flame } from './Flame';
import { t } from '../i18n';
import { StreakInfo, flameTier } from '../utils/streak';

interface StreakCardProps {
  streak: StreakInfo;
  onSick: () => void;
  onUndoSick: () => void;
}

/** Small half-width card next to the level card on Home. */
export const StreakCard: React.FC<StreakCardProps> = ({ streak, onSick, onUndoSick }) => {
  const lit = streak.current > 0 && streak.status !== 'broken';
  const tier = flameTier(streak.current, lit);
  const statusKey =
    streak.status === 'active' && streak.trainedToday ? 'doneToday' : streak.status;

  return (
    <Card compact className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <Flame tier={tier} className="h-9 w-9 shrink-0" />
        <div className="min-w-0">
          <p className="font-mono text-xl leading-none font-black">{streak.current}</p>
          <p className="mt-0.5 truncate text-[10px] leading-tight font-bold text-muted">
            {streak.best > 0 ? t('streak.best', { count: streak.best }) : t('streak.short')}
          </p>
        </div>
      </div>

      <p className="line-clamp-2 text-[10px] leading-snug font-semibold text-muted">
        {t(`streak.status.${statusKey}`)}
      </p>

      {streak.status === 'sick' ? (
        <button
          type="button"
          onClick={onUndoSick}
          className="min-h-8 w-full rounded-lg border border-line bg-bg text-[10px] font-bold text-muted"
        >
          {t('streak.undoSick')}
        </button>
      ) : (
        !streak.trainedToday && (
          <button
            type="button"
            onClick={onSick}
            className="min-h-8 w-full rounded-lg border border-line bg-bg text-[10px] font-bold text-muted active:bg-elevated"
          >
            {t('streak.sickButton')}
          </button>
        )
      )}
    </Card>
  );
};
