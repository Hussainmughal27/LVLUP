import React, { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';

export interface FoodDraft {
  name: string;
  emoji?: string;
  serving: string; // what one portion is, for example "1 plate"
  kcal: number; // per portion
  proteinG: number; // per portion
}

interface FoodSheetProps {
  /** A food to log, or null to type your own. */
  food: FoodDraft | null;
  /** Name to start with when typing your own. */
  initialName?: string;
  onAdd: (meal: { name: string; kcal: number; proteinG: number }) => void;
  onClose: () => void;
}

const STEP = 0.5;
const MIN_QTY = 0.5;
const MAX_QTY = 20;

const num = (value: string) => {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/** 1.5 -> "1½", 0.5 -> "½", 2 -> "2", 0.8 -> "0.8" */
export function quantityLabel(q: number): string {
  if (Math.abs(q * 2 - Math.round(q * 2)) > 1e-9) return String(Math.round(q * 100) / 100);
  const whole = Math.floor(q);
  if (q - whole >= 0.5) return whole > 0 ? `${whole}½` : '½';
  return String(whole);
}

const fieldClass =
  'min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base outline-none focus:border-accent';

/** Asks how much was eaten, then logs it. Used for listed foods and for foods the person types. */
export const FoodSheet: React.FC<FoodSheetProps> = ({ food, initialName, onAdd, onClose }) => {
  const custom = food === null || food.kcal === 0;
  const [name, setName] = useState(food?.name ?? initialName ?? '');
  const [kcalText, setKcalText] = useState(food && food.kcal > 0 ? String(food.kcal) : '');
  const [proteinText, setProteinText] = useState(food && food.kcal > 0 ? String(food.proteinG) : '');
  const [qtyText, setQtyText] = useState('1');

  const qty = Math.min(MAX_QTY, num(qtyText));
  const perKcal = custom ? num(kcalText) : food.kcal;
  const perProtein = custom ? num(proteinText) : food.proteinG;
  const totalKcal = Math.round(perKcal * qty);
  const totalProtein = Math.round(perProtein * qty);
  const finalName = (custom ? name.trim() : food.name) || '';
  const valid = finalName !== '' && perKcal > 0 && qty > 0;

  const bump = (delta: number) => {
    const next = Math.min(MAX_QTY, Math.max(MIN_QTY, (qty || 1) + delta));
    setQtyText(String(next));
  };

  const submit = () => {
    if (!valid) return;
    onAdd({
      name: qty === 1 ? finalName : `${finalName} ×${quantityLabel(qty)}`,
      kcal: totalKcal,
      proteinG: totalProtein,
    });
  };

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl border-t border-line bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-extrabold">
              {food?.emoji ? `${food.emoji} ` : ''}
              {custom && !name ? 'Your own food' : finalName}
            </h2>
            {!custom && <p className="text-sm text-muted">1 portion = {food.serving || 'as you logged it'}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {custom && (
          <div className="mt-4 space-y-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Name, for example mom's pulao"
              className={fieldClass}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={kcalText}
                onChange={(e) => setKcalText(e.target.value)}
                inputMode="numeric"
                placeholder="kcal in 1 portion"
                className={fieldClass}
              />
              <input
                value={proteinText}
                onChange={(e) => setProteinText(e.target.value)}
                inputMode="numeric"
                placeholder="Protein g (optional)"
                className={fieldClass}
              />
            </div>
          </div>
        )}

        <p className="mt-5 text-xs font-bold tracking-wider text-muted uppercase">How many portions?</p>
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            aria-label="Less"
            onClick={() => bump(-STEP)}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg active:bg-elevated"
          >
            <Minus className="h-5 w-5" />
          </button>
          <input
            value={qtyText}
            onChange={(e) => setQtyText(e.target.value)}
            inputMode="decimal"
            aria-label="Portions"
            className="h-14 min-w-0 flex-1 rounded-2xl border border-line bg-bg text-center font-mono text-3xl font-black outline-none focus:border-accent"
          />
          <button
            type="button"
            aria-label="More"
            onClick={() => bump(STEP)}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg active:bg-elevated"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex items-end justify-between rounded-2xl bg-bg px-4 py-3">
          <p className="font-mono text-3xl font-black text-accent">
            {totalKcal}
            <span className="text-base text-muted"> kcal</span>
          </p>
          {totalProtein > 0 && <p className="font-mono text-sm font-bold">{totalProtein} g protein</p>}
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={!valid}
          className="mt-4 min-h-14 w-full rounded-2xl bg-accent text-base font-black text-accent-ink disabled:opacity-40 active:opacity-90"
        >
          Add
        </button>
      </div>
    </div>
  );
};
