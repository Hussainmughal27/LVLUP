import React, { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { RoutineSheet } from './RoutineSheet';
import { RoutineBuilder } from './RoutineBuilder';
import routineData from '../data/routines.json';
import { Experience, Goal, Routine, Sex } from '../types/fitness';
import { PLAN_DAYS_OPTIONS, generatePlan, goalLabel } from '../utils/planGenerator';

const ROUTINES = routineData as unknown as Routine[];

const GOAL_ORDER: Goal[] = ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'];

const LEVEL_STYLE: Record<Routine['level'], string> = {
  Beginner: 'bg-accent/15 text-accent',
  Intermediate: 'bg-elevated text-ink',
  Advanced: 'bg-danger/15 text-danger',
};

type Opened = { routine: Routine; kind: 'ready' | 'generated' | 'custom' };

interface ExploreRoutinesProps {
  goal: Goal;
  restSeconds: number;
  unavailable: string[];
  customRoutines: Routine[];
  onStart: (routine: Routine, dayIndex: number) => void;
  onChangeCustom: (list: Routine[]) => void;
  onUseAsProgram: (routine: Routine) => void;
  sex: Sex | null;
  experience: Experience;
}

const Chip: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`min-h-10 shrink-0 rounded-xl border px-3.5 text-xs font-extrabold ${
      active ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-bg text-ink active:bg-elevated'
    }`}
  >
    {children}
  </button>
);

const RoutineCard: React.FC<{ routine: Routine; onOpen: () => void }> = ({ routine: r, onOpen }) => {
  const exerciseCount = r.days.reduce((n, d) => n + d.exercises.length, 0);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="anim-rise flex w-full items-center gap-3 rounded-3xl border border-line bg-surface p-4 text-left active:bg-elevated"
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-base font-black">{r.name}</p>
          <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${LEVEL_STYLE[r.level]}`}>
            {r.level}
          </span>
        </div>
        {r.description && <p className="text-xs leading-snug text-muted">{r.description}</p>}
        <p className="font-mono text-[11px] font-semibold text-muted">
          {r.days.length === 1 ? '1 workout' : `${r.daysPerWeek} days · ${r.days.length} workouts`} · {exerciseCount}{' '}
          exercises
        </p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
    </button>
  );
};

export const ExploreRoutines: React.FC<ExploreRoutinesProps> = ({
  goal,
  restSeconds,
  unavailable,
  customRoutines,
  onStart,
  onChangeCustom,
  onUseAsProgram,
  sex,
  experience,
}) => {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [building, setBuilding] = useState<{ initial?: Routine } | null>(null);
  const [planGoal, setPlanGoal] = useState<Goal>(goal);
  const [planDays, setPlanDays] = useState<number>(3);
  const [planError, setPlanError] = useState(false);
  const [filter, setFilter] = useState<'all' | Goal>('all');

  const list = useMemo(() => {
    const matches = ROUTINES.filter((r) => filter === 'all' || r.focus === filter);
    // Routines for the person's own goal come first
    return [...matches].sort((a, b) => Number(b.focus === goal) - Number(a.focus === goal));
  }, [filter, goal]);

  const createPlan = () => {
    const plan = generatePlan({ goal: planGoal, daysPerWeek: planDays, unavailable, sex, experience });
    if (plan.days.length === 0) {
      setPlanError(true);
      return;
    }
    setPlanError(false);
    setOpened({ routine: plan, kind: 'generated' });
  };

  const saveCustom = (routine: Routine) => {
    const exists = customRoutines.some((r) => r.id === routine.id);
    onChangeCustom(
      exists ? customRoutines.map((r) => (r.id === routine.id ? routine : r)) : [routine, ...customRoutines]
    );
  };

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-3xl border border-line bg-surface p-4">
        <div>
          <h2 className="text-base font-black">Build my plan</h2>
          <p className="mt-0.5 text-xs leading-snug text-muted">
            Pick your goal and how many days you can train. The plan uses only the exercises your gym has.
          </p>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {GOAL_ORDER.map((g) => (
            <Chip key={g} active={planGoal === g} onClick={() => setPlanGoal(g)}>
              {goalLabel(g, sex)}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {PLAN_DAYS_OPTIONS.map((d) => (
            <Chip key={d} active={planDays === d} onClick={() => setPlanDays(d)}>
              {d} days
            </Chip>
          ))}
        </div>
        {planError && (
          <p className="text-xs font-semibold text-danger">
            Your gym setup leaves out too many exercises. Open Profile, Settings, My gym and switch more on.
          </p>
        )}
        <button
          type="button"
          onClick={createPlan}
          className="min-h-12 w-full rounded-2xl bg-accent text-sm font-black text-accent-ink active:opacity-90"
        >
          Create my plan
        </button>
      </section>

      <button
        type="button"
        onClick={() => setBuilding({})}
        className="min-h-12 w-full rounded-2xl border border-dashed border-accent text-sm font-extrabold text-accent active:bg-elevated"
      >
        + Build your own workout
      </button>

      {customRoutines.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold tracking-wider text-muted uppercase">My routines</h2>
          {customRoutines.map((r) => (
            <RoutineCard key={r.id} routine={r} onOpen={() => setOpened({ routine: r, kind: 'custom' })} />
          ))}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xs font-bold tracking-wider text-muted uppercase">Ready made routines</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            All
          </Chip>
          {GOAL_ORDER.map((g) => (
            <Chip key={g} active={filter === g} onClick={() => setFilter(g)}>
              {goalLabel(g, sex)}
            </Chip>
          ))}
        </div>
        <div className="space-y-2.5">
          {list.length === 0 && <p className="text-sm text-muted">No routines for this goal yet.</p>}
          {list.map((r) => (
            <RoutineCard key={r.id} routine={r} onOpen={() => setOpened({ routine: r, kind: 'ready' })} />
          ))}
        </div>
      </section>

      {opened && (
        <RoutineSheet
          routine={opened.routine}
          restSeconds={restSeconds}
          unavailable={unavailable}
          onStart={(routine, dayIndex) => {
            setOpened(null);
            onStart(routine, dayIndex);
          }}
          onClose={() => setOpened(null)}
          onUseAsProgram={(routine) => {
            setOpened(null);
            onUseAsProgram(routine);
          }}
          onSave={
            opened.kind === 'generated'
              ? (routine) => {
                  saveCustom(routine);
                  setOpened(null);
                }
              : undefined
          }
          onEdit={
            opened.kind === 'custom' && opened.routine.days.length === 1
              ? (routine) => {
                  setOpened(null);
                  setBuilding({ initial: routine });
                }
              : undefined
          }
          onDelete={
            opened.kind === 'custom'
              ? (routine) => {
                  if (!window.confirm(`Delete "${routine.name}"?`)) return;
                  onChangeCustom(customRoutines.filter((r) => r.id !== routine.id));
                  setOpened(null);
                }
              : undefined
          }
        />
      )}

      {building && (
        <RoutineBuilder
          initial={building.initial}
          unavailable={unavailable}
          onSave={(routine) => {
            saveCustom(routine);
            setBuilding(null);
          }}
          onStartNow={(routine) => {
            setBuilding(null);
            onStart(routine, 0);
          }}
          onClose={() => setBuilding(null)}
        />
      )}
    </div>
  );
};
