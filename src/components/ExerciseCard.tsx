import React from 'react';
import { ChevronRight } from 'lucide-react';
import { t } from '../i18n';
import { Exercise } from '../types/fitness';

interface ExerciseCardProps {
    exercise: Exercise;
    prescription?: { sets: number; reps: string };
    onSelect?: (exercise: Exercise) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
    exercise,
    prescription,
    onSelect,
}) => {
    return (
        <button
            type="button"
            onClick={() => onSelect?.(exercise)}
            className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-[#272733] bg-[#16161D] p-3.5 text-left transition-colors active:bg-[#1E1E28]"
        >
            <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-[#F2F2F5]">
                    {exercise.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#8E8E9E]">
                    <span className="rounded-md bg-[#0B0B0F] px-2 py-0.5 font-medium text-[#C6FF3D]">
                        {t(`muscles.${exercise.muscle}`)}
                    </span>
                    <span>•</span>
                    <span>{t(`equipment.${exercise.equipment}`)}</span>
                </div>
            </div>

            {prescription ? (
                <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-xl bg-[#0B0B0F] px-3 py-1.5 font-mono text-xs font-bold text-[#F2F2F5]">
                        {prescription.sets} × {prescription.reps}
                    </span>
                    {onSelect && <ChevronRight className="h-4 w-4 text-[#8E8E9E]" />}
                </div>
            ) : (
                <ChevronRight className="h-5 w-5 shrink-0 text-[#8E8E9E]" />
            )}
        </button>
    );
};