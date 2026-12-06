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

export const StreakCard: React.FC<StreakCardProps> = ({ streak, onSick, onUndoSick }) => {
  const lit = streak.current > 0 && streak.status !== 'broken';
  const statusKey =
    streak.status === 'active' && streak.trainedToday ? 'doneToday' : streak.status;

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-4">
        <span
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
            lit ? 'bg-accent text-accent-ink' : 'bg-elevated text-muted'
          }`}
        >
          <Flame className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-3xl leading-none font-black">
            {streak.current}
            <span className="ml-2 font-sans text-xs font-bold text-muted">
              {t('streak.unit')}
            </span>
          </p>
          <p className="mt-1.5 text-xs leading-snug font-semibold text-muted">
            {t(`streak.status.${statusKey}`)}
          </p>
        </div>
        {streak.best > 0 && (
          <span className="shrink-0 rounded-lg bg-bg px-2.5 py-1 text-[11px] font-bold text-muted">
            {t('streak.best', { count: streak.best })}
          </span>
        )}
      </div>

      {streak.status === 'sick' ? (
        <button
          type="button"
          onClick={onUndoSick}
          className="min-h-11 w-full rounded-2xl border border-line bg-bg text-sm font-bold text-muted"
        >
          {t('streak.undoSick')}
        </button>
      ) : (
        !streak.trainedToday && (
          <button
            type="button"
            onClick={onSick}
            className="min-h-11 w-full rounded-2xl border border-line bg-bg text-sm font-bold text-muted active:bg-elevated"
          >
            {t('streak.sickButton')}
          </button>
        )
      )}
    </Card>
  );
};
