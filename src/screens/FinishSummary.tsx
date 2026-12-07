import React, { useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { t } from '../i18n';
import { Tone, WeightUnit, WorkoutSession } from '../types/fitness';
import { pickMessage } from '../utils/messages';
import { SpokenText } from '../components/SpokenText';
import { XPEarnedCard } from '../components/XPEarnedCard';
import { AwardResult } from '../utils/progression';
import {
  computeSessionVolumeKg,
  countDoneSets,
  formatDurationMinutes,
  formatVolume,
  formatWeight,
  getExerciseById,
  getExerciseLoadType,
} from '../utils/planHelpers';

interface FinishSummaryProps {
  session: WorkoutSession;
  tone: Tone;
  displayName: string;
  weightUnit: WeightUnit;
  award: AwardResult | null;
  onBackToToday: () => void;
}

export const FinishSummary: React.FC<FinishSummaryProps> = ({
  session,
  tone,
  displayName,
  weightUnit,
  award,
  onBackToToday,
}) => {
  const message = useMemo(
    () =>
      pickMessage('workoutDone', tone, {
        name: displayName,
        session: t(`sessions.${session.sessionKey}`),
      }),
    [tone, displayName, session.sessionKey]
  );

  const { done: doneSets } = countDoneSets(session);
  const volumeKg = computeSessionVolumeKg(session);
  const duration = formatDurationMinutes(session.startedAt, session.finishedAt);

  return (
    <div className="min-h-dvh space-y-5 bg-[#0B0B0F] px-4 pt-6 pb-10 text-[#F2F2F5]">
      <div className="rounded-3xl border border-[#272733] bg-[#16161D] p-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C6FF3D]/15 text-[#C6FF3D]">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <span className="mt-3 inline-block rounded-full bg-[#C6FF3D] px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#0B0B0F]">
          {t('summary.badge')}
        </span>

        <h1 className="mt-2 text-2xl font-black text-[#F2F2F5]">
          {t(`sessions.${session.sessionKey}`)}
        </h1>

        {message && (
          <SpokenText
            text={message}
            className="mt-4 rounded-2xl border border-[#C6FF3D]/40 bg-[#C6FF3D]/10 px-4 py-3 text-left text-sm leading-relaxed font-bold text-[#C6FF3D]"
          />
        )}

        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-[#0B0B0F] p-3">
            <p className="text-[11px] font-semibold text-[#8E8E9E]">
              {t('summary.totalSets')}
            </p>
            <p className="mt-1 font-mono text-lg font-black text-[#F2F2F5]">
              {doneSets}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0F] p-3">
            <p className="text-[11px] font-semibold text-[#8E8E9E]">
              {t('summary.totalVolume')}
            </p>
            <p className="mt-1 font-mono text-lg font-black text-[#C6FF3D]">
              {formatVolume(volumeKg, weightUnit)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0F] p-3">
            <p className="text-[11px] font-semibold text-[#8E8E9E]">
              {t('summary.duration')}
            </p>
            <p className="mt-1 font-mono text-lg font-black text-[#F2F2F5]">
              {duration}
            </p>
          </div>
        </div>
      </div>

      {award && <XPEarnedCard award={award} />}

      <section className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
          {t('summary.breakdownTitle')}
        </h2>

        {session.exercises.map((exLog, idx) => {
          const ex = getExerciseById(exLog.exerciseId);
          const loadType = exLog.loadType ?? getExerciseLoadType(ex);
          const completedSets = exLog.sets.filter((s) => s.done);

          return (
            <div
              key={`${exLog.exerciseId}-${idx}`}
              className="rounded-2xl border border-[#272733] bg-[#16161D] p-3.5"
            >
              <p className="text-sm font-bold text-[#F2F2F5]">
                {exLog.name ?? ex?.name ?? exLog.exerciseId}
              </p>

              {completedSets.length === 0 ? (
                <p className="mt-1 text-xs text-[#8E8E9E]">
                  {t('summary.noSetsDone')}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {completedSets.map((s, sIdx) => (
                    <span
                      key={sIdx}
                      className="rounded-lg bg-[#0B0B0F] px-2.5 py-1 font-mono text-xs font-bold text-[#F2F2F5]"
                    >
                      {s.setType && s.setType !== 'working' ? `${s.setType[0].toUpperCase()} · ` : ''}
                      {loadType === 'time'
                        ? `${s.reps}s`
                        : loadType === 'bodyweight'
                          ? s.weightKg > 0
                            ? `+${formatWeight(s.weightKg, weightUnit)} × ${s.reps}`
                            : `${s.reps} reps`
                          : `${formatWeight(s.weightKg, weightUnit)} × ${s.reps}`}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      <button
        type="button"
        onClick={onBackToToday}
        className="min-h-[56px] w-full rounded-2xl bg-[#C6FF3D] text-base font-black text-[#0B0B0F] active:opacity-90"
      >
        {t('summary.backToToday')}
      </button>
    </div>
  );
};