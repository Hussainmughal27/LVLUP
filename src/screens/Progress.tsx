import React, { useEffect, useState } from 'react';
import { Card, SectionTitle } from '../components/ui/Card';
import { t } from '../i18n';
import { storage } from '../storage';
import { WeightUnit, WorkoutSession } from '../types/fitness';
import {
  computeSessionVolumeKg,
  countDoneSets,
  formatShortDate,
  formatVolume,
} from '../utils/planHelpers';

interface ProgressProps {
  weightUnit: WeightUnit;
  onStorageError: () => void;
}

export const Progress: React.FC<ProgressProps> = ({ weightUnit, onStorageError }) => {
  const [recent, setRecent] = useState<WorkoutSession[]>([]);

  useEffect(() => {
    let active = true;
    storage
      .listSessions()
      .then((all) => {
        if (active) {
          setRecent(all.filter((s) => s.status === 'completed').slice(0, 10));
        }
      })
      .catch(onStorageError);
    return () => {
      active = false;
    };
  }, [onStorageError]);

  return (
    <div className="space-y-6 px-4 pt-6 pb-28">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black">{t('progress.title')}</h1>
        <span className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
          {t('progress.phase4Note')}
        </span>
      </div>

      <section className="space-y-2.5">
        <SectionTitle>{t('progress.recentWorkoutsTitle')}</SectionTitle>
        {recent.length === 0 ? (
          <Card className="text-sm text-muted">{t('progress.noWorkouts')}</Card>
        ) : (
          <div className="space-y-2">
            {recent.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3"
              >
                <div>
                  <p className="text-sm font-extrabold">
                    {t(`sessions.${s.sessionKey}`)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatShortDate(s.date)} •{' '}
                    {t('progress.setsLabel', { count: countDoneSets(s).done })}
                  </p>
                </div>
                <span className="rounded-xl bg-bg px-3 py-1.5 font-mono text-xs font-extrabold text-accent">
                  {formatVolume(computeSessionVolumeKg(s), weightUnit)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
