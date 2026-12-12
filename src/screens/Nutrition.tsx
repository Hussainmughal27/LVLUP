import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, Plus, ScanLine, Search, X } from 'lucide-react';
import { Card, SectionTitle } from '../components/ui/Card';
import { generateId, getLocalDateISO } from '../storage';
import { navigate } from '../router';
import { Meal, UserSettings } from '../types/fitness';
import { FoodSheet, FoodDraft } from '../components/FoodSheet';
import { ScanSoonSheet } from '../components/ScanSoonSheet';
import { emojiFor, FOODS, FOOD_GROUPS, FoodGroup } from '../data/foods';
import { dailyTargets, dayTotals, recentFoods } from '../utils/nutrition';

interface NutritionProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

/** Fade the list out at the edges that have more to scroll, like a phone's own lists. */
const fadeMask = (atTop: boolean, atBottom: boolean): React.CSSProperties => {
  const mask = `linear-gradient(to bottom, ${atTop ? '#000' : 'transparent'} 0, #000 28px, #000 calc(100% - 36px), ${atBottom ? '#000' : 'transparent'} 100%)`;
  return { maskImage: mask, WebkitMaskImage: mask };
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
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<FoodGroup | 'all'>('all');
  const [scan, setScan] = useState(false);
  const [edges, setEdges] = useState({ top: true, bottom: false });
  const listRef = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState<{ food: FoodDraft | null; name?: string } | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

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

  const readEdges = () => {
    const el = listRef.current;
    if (!el) return;
    const top = el.scrollTop <= 2;
    const bottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    setEdges((cur) => (cur.top === top && cur.bottom === bottom ? cur : { top, bottom }));
  };

  // A new search or category starts from the top of the list.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
    readEdges();
  }, [group, q]);

  const showToast = (text: string, undo?: () => void) => {
    setToast({ text, undo });
    window.setTimeout(() => setToast((cur) => (cur && cur.text === text ? null : cur)), 3500);
  };

  const removeMeal = (meal: Meal) => {
    const before = meals;
    setMeals(meals.filter((x) => x.id !== meal.id));
    showToast(`Removed ${meal.name}`, () => {
      setMeals(before);
      setToast(null);
    });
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

      <section className="space-y-2">
        <SectionTitle>{label}</SectionTitle>
        {meals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line px-4 py-5 text-center text-sm text-muted">
            Nothing logged yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {meals.map((m) => (
              <div key={m.id} className="flex flex-col rounded-2xl border border-line bg-surface p-3">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg text-xl" aria-hidden>
                    {emojiFor(m.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm leading-tight font-bold">{m.name}</p>
                    <p className="mt-1 font-mono text-[11px] text-muted">
                      {m.kcal} kcal{m.proteinG > 0 ? ` · ${m.proteinG} g` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeMeal(m)}
                  className="mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-line text-xs font-bold text-muted active:bg-elevated"
                >
                  <X className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle>Add food</SectionTitle>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScan(true)}
              className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-bg px-3 text-xs font-extrabold active:opacity-70"
            >
              <ScanLine className="h-3.5 w-3.5" />
              Scan
              <span className="rounded-md bg-accent px-1.5 py-0.5 text-[9px] font-black text-accent-ink">PRO</span>
            </button>
            <button
              type="button"
              onClick={() => setSheet({ food: null })}
              className="flex h-9 items-center gap-1.5 rounded-full border border-accent px-3.5 text-xs font-extrabold text-accent active:opacity-70"
            >
              <Plus className="h-3.5 w-3.5" />
              My own
            </button>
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
        {matches.length === 0 ? (
          <div className="space-y-2 py-2 text-center">
            <p className="text-sm text-muted">Not in the list.</p>
            <button
              type="button"
              onClick={() => setSheet({ food: null, name: query.trim() })}
              className="min-h-11 rounded-2xl bg-accent px-5 text-sm font-black text-accent-ink"
            >
              Add your own
            </button>
          </div>
        ) : (
          <div
            ref={listRef}
            onScroll={readEdges}
            className="max-h-[308px] overflow-y-auto overscroll-contain [scrollbar-width:none]"
            style={fadeMask(edges.top, edges.bottom)}
          >
            <ul>
              {matches.map((f) => (
                <li key={f.name}>
                  <button
                    type="button"
                    onClick={() => setSheet({ food: f })}
                    className="flex min-h-14 w-full items-center gap-3 py-2 text-left active:opacity-70"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg text-xl" aria-hidden>
                      {f.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{f.name}</span>
                      <span className="block font-mono text-[11px] text-muted">
                        {f.serving} · {f.kcal} kcal
                        {f.proteinG > 0 ? ` · ${f.proteinG} g protein` : ''}
                      </span>
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bg text-accent">
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {recent.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-bold tracking-wider text-muted uppercase">Eat again</p>
            <div className="flex flex-wrap gap-2">
              {recent.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSheet({ food: { name: m.name, serving: '', kcal: m.kcal, proteinG: m.proteinG } })}
                  className="min-h-10 rounded-xl border border-line bg-bg px-3 text-xs font-bold active:bg-elevated"
                >
                  {m.name} · {m.kcal}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {scan && <ScanSoonSheet onClose={() => setScan(false)} />}

      {sheet && (
        <FoodSheet
          key={sheet.food?.name ?? sheet.name ?? 'custom'}
          food={sheet.food}
          initialName={sheet.name}
          onClose={() => setSheet(null)}
          onAdd={(meal) => {
            add(meal);
            setSheet(null);
            navigator.vibrate?.(12);
            showToast(`Added ${meal.name}`);
          }}
        />
      )}

      {toast && (
        <div className="anim-fade pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-[60] flex justify-center px-4">
          <div className="pointer-events-auto flex max-w-full items-center gap-3 rounded-2xl border border-line bg-elevated px-4 py-3 text-sm font-bold shadow-lg">
            <span className="truncate">{toast.text}</span>
            {toast.undo && (
              <button type="button" onClick={toast.undo} className="shrink-0 font-black text-accent">
                Undo
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
