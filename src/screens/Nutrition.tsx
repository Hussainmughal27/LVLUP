import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, X } from 'lucide-react';
import { Card, SectionTitle } from '../components/ui/Card';
import { generateId, getLocalDateISO } from '../storage';
import { navigate } from '../router';
import { Meal, UserSettings } from '../types/fitness';
import { dailyTargets, dayTotals, recentFoods } from '../utils/nutrition';

interface NutritionProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const numberOr = (value: string, fallback = 0) => {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const Bar: React.FC<{ value: number; max: number; over?: boolean }> = ({ value, max, over }) => (
  <div className="h-2.5 overflow-hidden rounded-full bg-bg">
    <div
      className={`h-full rounded-full transition-all duration-500 ${over ? 'bg-danger' : 'bg-accent'}`}
      style={{ width: `${Math.min(100, max > 0 ? (value / max) * 100 : 0)}%` }}
    />
  </div>
);

/** Daily calories and protein: a target from the person's body and goal, and a simple food log. */
export const Nutrition: React.FC<NutritionProps> = ({ settings, onUpdateSettings }) => {
  const [offset, setOffset] = useState(0); // 0 = today, -1 = yesterday ...
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');

  const date = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d;
  }, [offset]);
  const dateKey = getLocalDateISO(date);
  const meals = settings.mealLog[dateKey] ?? [];
  const totals = dayTotals(meals);
  const targets = dailyTargets(settings);
  const recent = recentFoods(settings.mealLog);

  const setMeals = (list: Meal[]) => {
    const next = { ...settings.mealLog };
    if (list.length === 0) delete next[dateKey];
    else next[dateKey] = list;
    onUpdateSettings({ mealLog: next });
  };

  const add = (meal: Omit<Meal, 'id' | 'at'>) =>
    setMeals([...meals, { ...meal, id: generateId(), at: Date.now() }]);

  const submit = () => {
    const kcalNum = Math.round(numberOr(kcal, -1));
    if (!name.trim() || kcalNum <= 0) return;
    add({ name: name.trim(), kcal: kcalNum, proteinG: Math.round(numberOr(protein)) });
    setName('');
    setKcal('');
    setProtein('');
  };

  const label =
    offset === 0
      ? 'Today'
      : offset === -1
        ? 'Yesterday'
        : date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const inputClass =
    'min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base outline-none focus:border-accent';

  return (
    <div className="space-y-4 px-4 pt-5 pb-10">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Back"
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-surface"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="flex-1 text-2xl font-black">Calories</h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous day"
            onClick={() => setOffset((o) => o - 1)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="min-w-20 text-center text-xs font-extrabold">{label}</span>
          <button
            type="button"
            aria-label="Next day"
            disabled={offset >= 0}
            onClick={() => setOffset((o) => Math.min(0, o + 1))}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      <Card className="space-y-4">
        {targets ? (
          <>
            <div className="flex items-end justify-between">
              <div>
                <p className="font-mono text-4xl font-black">
                  {totals.kcal}
                  <span className="text-lg text-muted"> / {targets.kcal}</span>
                </p>
                <p className="text-xs font-semibold text-muted">kcal eaten</p>
              </div>
              <p className={`text-sm font-extrabold ${totals.kcal > targets.kcal ? 'text-danger' : 'text-accent'}`}>
                {totals.kcal > targets.kcal
                  ? `${totals.kcal - targets.kcal} over`
                  : `${targets.kcal - totals.kcal} left`}
              </p>
            </div>
            <Bar value={totals.kcal} max={targets.kcal} over={totals.kcal > targets.kcal} />
            <div>
              <div className="mb-1.5 flex justify-between text-xs font-bold">
                <span>Protein</span>
                <span className="font-mono">
                  {totals.proteinG} / {targets.proteinG} g
                </span>
              </div>
              <Bar value={totals.proteinG} max={targets.proteinG} />
            </div>
            <p className="text-[11px] leading-snug text-muted">
              Starting target for your goal: about {targets.carbsG} g carbs and {targets.fatG} g fat as well. It is
              an estimate. Adjust it by what your weight does over two or three weeks.
            </p>
          </>
        ) : (
          <div className="space-y-2">
            <p className="font-mono text-4xl font-black">{totals.kcal}</p>
            <p className="text-xs font-semibold text-muted">kcal eaten</p>
            <p className="text-sm leading-snug text-muted">
              Add your age, height and weight in Profile, Settings to get a daily target.
            </p>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Add food</SectionTitle>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="What did you eat? For example chicken rice"
          className={inputClass}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            value={kcal}
            onChange={(e) => setKcal(e.target.value)}
            inputMode="numeric"
            placeholder="Calories"
            className={inputClass}
          />
          <input
            value={protein}
            onChange={(e) => setProtein(e.target.value)}
            inputMode="numeric"
            placeholder="Protein g (optional)"
            className={inputClass}
          />
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={!name.trim() || numberOr(kcal, -1) <= 0}
          className="min-h-12 w-full rounded-2xl bg-accent text-sm font-black text-accent-ink disabled:opacity-40"
        >
          Add
        </button>
        {recent.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-bold tracking-wider text-muted uppercase">Eat again</p>
            <div className="flex flex-wrap gap-2">
              {recent.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => add({ name: m.name, kcal: m.kcal, proteinG: m.proteinG })}
                  className="min-h-10 rounded-xl border border-line bg-bg px-3 text-xs font-bold active:bg-elevated"
                >
                  {m.name} · {m.kcal}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      <section className="space-y-2">
        <SectionTitle>{label}</SectionTitle>
        {meals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
            Nothing logged yet.
          </p>
        ) : (
          meals.map((m) => (
            <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{m.name}</p>
                <p className="font-mono text-[11px] text-muted">
                  {m.kcal} kcal{m.proteinG > 0 ? ` · ${m.proteinG} g protein` : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${m.name}`}
                onClick={() => setMeals(meals.filter((x) => x.id !== m.id))}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-muted active:bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
};
