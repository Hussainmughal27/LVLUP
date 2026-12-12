import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Plus, Search, X } from 'lucide-react';
import { Card, SectionTitle } from '../components/ui/Card';
import { generateId, getLocalDateISO } from '../storage';
import { navigate } from '../router';
import { Meal, UserSettings } from '../types/fitness';
import { FOODS, FOOD_GROUPS, Food, FoodGroup } from '../data/foods';
import { dailyTargets, dayTotals, recentFoods } from '../utils/nutrition';

interface NutritionProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const numberOr = (value: string, fallback = 0) => {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const PORTIONS: { value: number; label: string }[] = [
  { value: 0.5, label: '½' },
  { value: 1, label: '1' },
  { value: 1.5, label: '1½' },
  { value: 2, label: '2' },
];
const FIRST_SHOWN = 8;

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
  const [custom, setCustom] = useState(false);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FoodGroup | 'all'>('all');
  const [portion, setPortion] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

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

  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      FOODS.filter(
        (f) => (group === 'all' || f.group === group) && (q === '' || f.name.toLowerCase().includes(q)),
      ),
    [group, q],
  );
  const searching = q !== '' || group !== 'all';
  const shown = searching || showAll ? matches : matches.slice(0, FIRST_SHOWN);

  const addFood = (f: Food) => {
    const portionLabel = PORTIONS.find((p) => p.value === portion)?.label ?? '1';
    add({
      name: portion === 1 ? f.name : `${f.name} ×${portionLabel}`,
      kcal: Math.round(f.kcal * portion),
      proteinG: Math.round(f.proteinG * portion),
    });
    navigator.vibrate?.(12);
    setFlash(f.name);
    window.setTimeout(() => setFlash((cur) => (cur === f.name ? null : cur)), 1100);
  };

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
          </>
        ) : (
          <div className="space-y-2">
            <p className="font-mono text-4xl font-black">{totals.kcal}</p>
            <p className="text-xs font-semibold text-muted">kcal eaten</p>
            <p className="text-sm text-muted">Add your age, height and weight in Profile to get a daily target.</p>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle>Quick add</SectionTitle>
          <div className="flex items-center gap-1" role="group" aria-label="Portion">
            {PORTIONS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPortion(p.value)}
                aria-pressed={portion === p.value}
                className={`h-9 min-w-9 rounded-xl px-2 text-xs font-extrabold transition-colors ${
                  portion === p.value ? 'bg-accent text-accent-ink' : 'border border-line bg-bg text-muted'
                }`}
              >
                ×{p.label}
              </button>
            ))}
          </div>
        </div>
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search roti, biryani, chai"
            className={`${inputClass} pl-10`}
          />
        </label>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {[{ id: 'all' as const, label: 'All' }, ...FOOD_GROUPS].map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroup(g.id)}
              aria-pressed={group === g.id}
              className={`h-9 shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
                group === g.id ? 'bg-accent text-accent-ink' : 'border border-line bg-bg text-muted'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="py-3 text-center text-sm text-muted">No match. Add it below.</p>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((f) => (
              <li key={f.name}>
                <button
                  type="button"
                  onClick={() => addFood(f)}
                  className="flex min-h-14 w-full items-center gap-3 py-2 text-left active:opacity-70"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{f.name}</span>
                    <span className="block font-mono text-[11px] text-muted">
                      {f.serving} · {Math.round(f.kcal * portion)} kcal
                      {f.proteinG > 0 ? ` · ${Math.round(f.proteinG * portion)} g protein` : ''}
                    </span>
                  </span>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                      flash === f.name ? 'bg-accent text-accent-ink' : 'bg-bg text-accent'
                    }`}
                  >
                    {flash === f.name ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!searching && !showAll && matches.length > FIRST_SHOWN && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="min-h-11 w-full rounded-2xl border border-line text-sm font-bold text-muted"
          >
            Show all {matches.length}
          </button>
        )}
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

      <Card className="space-y-3">
        <button
          type="button"
          onClick={() => setCustom((v) => !v)}
          aria-expanded={custom}
          className="flex min-h-9 w-full items-center justify-between text-left"
        >
          <span className="text-xs font-bold tracking-wider text-muted uppercase">Something else</span>
          <ChevronRight className={`h-4 w-4 text-muted transition-transform ${custom ? 'rotate-90' : ''}`} />
        </button>
        {custom && (
          <>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Name"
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
                placeholder="Protein g"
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
          </>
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
