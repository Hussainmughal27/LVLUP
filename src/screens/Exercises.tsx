import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ExerciseCard } from '../components/ExerciseCard';
import { t } from '../i18n';
import { EquipmentType, Exercise, MuscleGroup } from '../types/fitness';
import { EXERCISES } from '../utils/planHelpers';

interface ExercisesProps {
    onSelectExercise: (exercise: Exercise) => void;
    unavailable: string[];
}

const EQUIPMENT_FILTERS: ('all' | EquipmentType)[] = [
    'all',
    'machine',
    'cable',
    'barbell',
    'dumbbell',
    'bodyweight',
];

const MUSCLE_FILTERS: ('all' | MuscleGroup)[] = [
    'all',
    'chest',
    'back',
    'shoulders',
    'biceps',
    'triceps',
    'quads',
    'hamstrings',
    'glutes',
    'calves',
    'core',
];

export const Exercises: React.FC<ExercisesProps> = ({ onSelectExercise, unavailable }) => {
    const [query, setQuery] = useState('');
    const [selectedMuscle, setSelectedMuscle] = useState<'all' | MuscleGroup>('all');
    const [selectedEquipment, setSelectedEquipment] = useState<'all' | EquipmentType>('all');
    const [hideMissing, setHideMissing] = useState(true);

    const filteredExercises = useMemo(() => {
        const q = query.trim().toLowerCase();
        return EXERCISES.filter((ex) => {
            const matchesMuscle =
                selectedMuscle === 'all' || ex.muscle === selectedMuscle;
            const matchesEquipment =
                selectedEquipment === 'all' || ex.equipment === selectedEquipment;
            if (hideMissing && unavailable.includes(ex.id)) return false;
            const matchesQuery =
                !q ||
                ex.name.toLowerCase().includes(q) ||
                ex.equipment.toLowerCase().includes(q) ||
                ex.muscle.toLowerCase().includes(q);
            return matchesMuscle && matchesEquipment && matchesQuery;
        });
    }, [query, selectedMuscle, selectedEquipment, hideMissing, unavailable]);

    return (
        <div className="space-y-4 px-4 pt-4 pb-28">
            <h1 className="text-2xl font-black text-[#F2F2F5]">
                {t('exercises.title')}
            </h1>

            {/* Search Input */}
            <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E9E]" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('exercises.searchPlaceholder')}
                    className="min-h-[48px] w-full rounded-2xl border border-[#272733] bg-[#16161D] pr-11 pl-10 text-sm text-[#F2F2F5] placeholder-[#8E8E9E] focus:border-[#C6FF3D] focus:outline-none"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label={t('exercises.close')}
                        className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-[#8E8E9E]"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>

            {/* Muscle Filter Chips */}
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {MUSCLE_FILTERS.map((muscle) => {
                    const isActive = selectedMuscle === muscle;
                    return (
                        <button
                            key={muscle}
                            type="button"
                            onClick={() => setSelectedMuscle(muscle)}
                            className={`min-h-[48px] shrink-0 rounded-xl border px-3.5 text-xs font-bold transition-colors ${isActive
                                    ? 'border-[#C6FF3D] bg-[#C6FF3D] text-[#0B0B0F]'
                                    : 'border-[#272733] bg-[#16161D] text-[#F2F2F5] active:bg-[#1E1E28]'
                                }`}
                        >
                            {muscle === 'all'
                                ? t('exercises.allFilter')
                                : t(`muscles.${muscle}`)}
                        </button>
                    );
                })}
            </div>

            {/* Equipment Filter Chips */}
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                {EQUIPMENT_FILTERS.map((eq) => {
                    const isActive = selectedEquipment === eq;
                    return (
                        <button
                            key={eq}
                            type="button"
                            onClick={() => setSelectedEquipment(eq)}
                            className={`min-h-[40px] shrink-0 rounded-xl border px-3.5 text-xs font-bold transition-colors ${isActive
                                    ? 'border-[#C6FF3D] bg-[#C6FF3D]/15 text-[#C6FF3D]'
                                    : 'border-[#272733] bg-[#16161D] text-[#8E8E9E] active:bg-[#1E1E28]'
                                }`}
                        >
                            {eq === 'all' ? t('exercises.allFilter') : t(`equipment.${eq}`)}
                        </button>
                    );
                })}
            </div>

            {unavailable.length > 0 && (
                <button
                    type="button"
                    onClick={() => setHideMissing((v) => !v)}
                    className="min-h-[40px] w-full rounded-xl border border-[#272733] bg-[#16161D] text-xs font-bold text-[#8E8E9E]"
                >
                    {hideMissing
                        ? `Hiding ${unavailable.length} not at my gym. Tap to show all`
                        : 'Showing all exercises. Tap to hide ones my gym does not have'}
                </button>
            )}

            {/* Exercise List */}
            {filteredExercises.length === 0 ? (
                <div className="rounded-2xl border border-[#272733] bg-[#16161D] p-6 text-center text-sm text-[#8E8E9E]">
                    {t('exercises.noResults')}
                </div>
            ) : (
                <div className="space-y-2.5">
                    {filteredExercises.map((ex) => (
                        <ExerciseCard
                            key={ex.id}
                            exercise={ex}
                            onSelect={onSelectExercise}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};
