import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { RoutineSheet } from './RoutineSheet';
import routineData from '../data/routines.json';
import { Routine } from '../types/fitness';

const ROUTINES = routineData as unknown as Routine[];

const LEVEL_STYLE: Record<Routine['level'], string> = {
  Beginner: 'bg-accent/15 text-accent',
  Intermediate: 'bg-elevated text-ink',
  Advanced: 'bg-danger/15 text-danger',
};

interface ExploreRoutinesProps {
  restSeconds: number;
  unavailable: string[];
  onStart: (routine: Routine, dayIndex: number) => void;
}

export const ExploreRoutines: React.FC<ExploreRoutinesProps> = ({
  restSeconds,
  unavailable,
  onStart,
}) => {
  const [open, setOpen] = useState<Routine | null>(null);

  return (
    <div className="space-y-3">
      <p className="text-sm leading-snug text-muted">
        Ready made routines. Open one to see every day, then start it.
      </p>
      <div className="space-y-2.5">
        {ROUTINES.map((r) => {
          const exerciseCount = r.days.reduce((n, d) => n + d.exercises.length, 0);
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setOpen(r)}
              className="anim-rise flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-4 text-left active:bg-elevated"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-black">{r.name}</p>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${LEVEL_STYLE[r.level]}`}
                  >
                    {r.level}
                  </span>
                </div>
                <p className="text-xs leading-snug text-muted">{r.description}</p>
                <p className="font-mono text-[11px] font-semibold text-muted">
                  {r.daysPerWeek} days · {r.days.length} workouts · {exerciseCount} exercises
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
            </button>
          );
        })}
      </div>

      {open && (
        <RoutineSheet
          routine={open}
          restSeconds={restSeconds}
          unavailable={unavailable}
          onStart={(routine, dayIndex) => {
            setOpen(null);
            onStart(routine, dayIndex);
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
};
