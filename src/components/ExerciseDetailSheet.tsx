import React from 'react';
import { Film, X } from 'lucide-react';
import { t } from '../i18n';
import { Exercise } from '../types/fitness';

interface ExerciseDetailSheetProps {
    exercise: Exercise | null;
    onClose: () => void;
}

export const ExerciseDetailSheet: React.FC<ExerciseDetailSheetProps> = ({
    exercise,
    onClose,
}) => {
    if (!exercise) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
            onClick={onClose}
        >
            <div
                className="w-full max-w-[390px] rounded-t-3xl border-t border-[#272733] bg-[#16161D] p-5 pb-8 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#272733]" />

                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-extrabold text-[#F2F2F5]">
                            {exercise.name}
                        </h2>
                        <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold">
                            <span className="rounded-lg bg-[#C6FF3D] px-2.5 py-1 text-[#0B0B0F]">
                                {t(`muscles.${exercise.muscle}`)}
                            </span>
                            <span className="rounded-lg border border-[#272733] bg-[#0B0B0F] px-2.5 py-1 text-[#F2F2F5]">
                                {t(`equipment.${exercise.equipment}`)}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('exercises.close')}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#272733] bg-[#0B0B0F] text-[#F2F2F5] active:bg-[#1E1E28]"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Media Placeholder Box */}
                <div className="mt-4 flex h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#272733] bg-[#0B0B0F] px-4 text-center">
                    <Film className="h-7 w-7 text-[#8E8E9E]" />
                    <p className="text-xs font-medium text-[#8E8E9E]">
                        {t('exercises.mediaPlaceholder')}
                    </p>
                </div>

                {/* Form Cues */}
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
            </div>
        </div>
    );
};