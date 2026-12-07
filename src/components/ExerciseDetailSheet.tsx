import React, { useState } from 'react';
import { X } from 'lucide-react';
import { t } from '../i18n';
import { Exercise } from '../types/fitness';
import { cueClip, howtoClip } from '../utils/audio';
import { ExerciseAnimation } from './ExerciseAnimation';
import { SpeakButton } from './SpeakButton';

interface ExerciseDetailSheetProps {
  exercise: Exercise | null;
  onClose: () => void;
}

const VISIBLE_STEPS = 3;

const SheetBody: React.FC<{ exercise: Exercise; onClose: () => void }> = ({
  exercise,
  onClose,
}) => {
  const [showAll, setShowAll] = useState(false);
  const steps = exercise.instructions ?? [];
  const visibleSteps = showAll ? steps : steps.slice(0, VISIBLE_STEPS);
  const frames = exercise.media?.frames ?? [];
  // One speaker for the whole guide: every cue, then the how-to steps.
  const guideClips = [
    ...exercise.cues.map((_, i) => cueClip(exercise.id, i)),
    howtoClip(exercise.id),
  ];

  return (
    <div
      className="anim-sheet max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl border-t border-[#272733] bg-[#16161D] p-5 pb-8 shadow-2xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#272733]" />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#F2F2F5]">{exercise.name}</h2>
          <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold">
            <span className="rounded-lg bg-[#C6FF3D] px-2.5 py-1 text-[#0B0B0F]">
              {t(`muscles.${exercise.muscle}`)}
            </span>
            <span className="rounded-lg border border-[#272733] bg-[#0B0B0F] px-2.5 py-1 text-[#F2F2F5]">
              {t(`equipment.${exercise.equipment}`)}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <SpeakButton clips={guideClips} size="lg" />
          <button
          type="button"
          onClick={onClose}
          aria-label={t('exercises.close')}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#272733] bg-[#0B0B0F] text-[#F2F2F5] active:bg-[#1E1E28]"
        >
          <X className="h-5 w-5" />
        </button>
        </div>
      </div>

      <div className="mt-4">
        <ExerciseAnimation
          key={frames.join('|')}
          frames={frames}
          alt={exercise.name}
        />
      </div>

      <div className="mt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
          {t('exercises.cuesTitle')}
        </h3>
        <ul className="mt-2.5 space-y-2.5">
          {exercise.cues.map((cue, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-xl bg-[#0B0B0F] p-3 text-sm leading-snug text-[#F2F2F5]"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C6FF3D]/15 text-xs font-bold text-[#C6FF3D]">
                {idx + 1}
              </span>
              <span>{cue}</span>
                          </li>
          ))}
        </ul>
      </div>

      {steps.length > 0 && (
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
              {t('exercises.howToTitle')}
            </h3>
          <ol className="mt-2.5 space-y-2.5">
            {visibleSteps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-[#F2F2F5]"
              >
                <span className="w-5 shrink-0 text-right font-mono text-xs font-bold text-[#8E8E9E]">
                  {idx + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          {steps.length > VISIBLE_STEPS && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="mt-3 min-h-[48px] w-full rounded-2xl border border-[#272733] bg-[#0B0B0F] text-sm font-bold text-[#F2F2F5] active:bg-[#1E1E28]"
            >
              {showAll ? t('exercises.showLess') : t('exercises.showAll')}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const ExerciseDetailSheet: React.FC<ExerciseDetailSheetProps> = ({
  exercise,
  onClose,
}) => {
  if (!exercise) return null;

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <SheetBody key={exercise.id} exercise={exercise} onClose={onClose} />
    </div>
  );
};
