import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { BrandHero } from '../components/BrandHero';
import { Button } from '../components/ui/Button';
import { t } from '../i18n';
import { Experience, Goal, Sex, UserSettings } from '../types/fitness';
import { GYM_PRESETS, unavailableFor } from '../utils/gym';
import { generatePlan, goalHint, goalLabel } from '../utils/planGenerator';
import { cleanName, LIMITS, parseBounded } from '../utils/profile';

export type ProfileInput = Pick<
  UserSettings,
  | 'displayName'
  | 'ageYears'
  | 'heightCm'
  | 'weightKg'
  | 'goal'
  | 'sex'
  | 'experience'
  | 'trainingDays'
  | 'unavailableExercises'
>;

interface WelcomeProps {
  initial: UserSettings;
  onComplete: (profile: ProfileInput) => void;
}

const GOALS_BY_SEX: Record<'female' | 'male' | 'other', Goal[]> = {
  female: ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'],
  male: ['muscle_gain', 'shape', 'fat_loss', 'strength', 'general'],
  other: ['shape', 'muscle_gain', 'fat_loss', 'strength', 'general'],
};
const SEX_OPTIONS: { id: Sex; label: string }[] = [
  { id: 'female', label: 'Woman' },
  { id: 'male', label: 'Man' },
  { id: 'other', label: 'Other' },
];
const EXPERIENCE_OPTIONS: { id: Experience; label: string; hint: string }[] = [
  { id: 'beginner', label: 'Beginner', hint: 'New, or less than 6 months' },
  { id: 'intermediate', label: 'Intermediate', hint: '6 months to 2 years' },
  { id: 'advanced', label: 'Advanced', hint: 'More than 2 years' },
];
const DAY_OPTIONS = [2, 3, 4, 5, 6, 7];
const INPUT_STEPS = 5;
const FINAL_STEP = 6;

const inputClass =
  'mt-2 min-h-14 w-full rounded-2xl border border-line bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none';

export const Welcome: React.FC<WelcomeProps> = ({ initial, onComplete }) => {
  // 0 intro, 1 name, 2 about you, 3 goal, 4 level and days, 5 gym, 6 your plan
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial.displayName);
  const [age, setAge] = useState(initial.ageYears?.toString() ?? '');
  const [height, setHeight] = useState(initial.heightCm?.toString() ?? '');
  const [weight, setWeight] = useState(initial.weightKg?.toString() ?? '');
  const [sex, setSex] = useState<Sex | null>(initial.sex);
  const [goal, setGoal] = useState<Goal>(initial.goal);
  const [experience, setExperience] = useState<Experience>(initial.experience);
  const [days, setDays] = useState<number>(initial.trainingDays);
  const [gym, setGym] = useState<(typeof GYM_PRESETS)[number]['id']>('full');

  const cleanedName = cleanName(name);
  const ageNum = parseBounded(age, LIMITS.age);
  const heightNum = parseBounded(height, LIMITS.height);
  const weightNum = parseBounded(weight, LIMITS.weight);

  const bodyTouched = age !== '' || height !== '' || weight !== '';
  const bodyValid = ageNum !== null && heightNum !== null && weightNum !== null;

  const canNext =
    step === 1 ? cleanedName.length > 0 : step === 2 ? bodyValid && sex !== null : true;

  const next = () => {
    if (canNext) setStep((s) => Math.min(FINAL_STEP, s + 1));
  };

  const unavailable = unavailableFor(GYM_PRESETS.find((p) => p.id === gym)?.has ?? []);
  // Shown on the last step so the person sees what they are getting before they start
  const preview =
    step === FINAL_STEP
      ? generatePlan({ goal, daysPerWeek: days, unavailable, sex, experience })
      : null;

  const finish = () =>
    onComplete({
      displayName: cleanedName,
      ageYears: ageNum,
      heightCm: heightNum,
      weightKg: weightNum,
      goal,
      sex,
      experience,
      trainingDays: days,
      unavailableExercises: unavailable,
    });

  if (step === 0) {
    return (
      <div className="flex min-h-dvh flex-col justify-between px-6 pt-16 pb-10">
        <div key="intro" className="anim-page">
          <h1 className="text-6xl font-black tracking-tight text-accent">
            {APP_CONFIG.name}
          </h1>
          <p className="mt-3 text-lg font-semibold text-muted">
            {APP_CONFIG.tagline}
          </p>
        </div>
        <BrandHero className="anim-pop mx-auto w-full max-w-[300px]" />
        <Button size="lg" full onClick={next}>
          {t('welcome.getStarted')}
        </Button>
      </div>
    );
  }

  if (step === FINAL_STEP) {
    return (
      <div className="flex min-h-dvh flex-col justify-between px-6 pt-24 pb-10">
        <div key="final" className="anim-page">
          <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-accent-ink">
            <Check className="h-9 w-9 stroke-[3]" />
          </span>
          <h1 className="mt-6 text-3xl leading-tight font-black">
            {t('welcome.finalTitle', { name: cleanedName })}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t('welcome.finalBody')}
          </p>
          {preview && (
            <div className="mt-5 space-y-2 rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">Your plan</p>
              <p className="text-lg font-black">{preview.name}</p>
              <p className="text-xs font-semibold text-muted">
                {goalLabel(goal, sex)} · {preview.days.length} workouts a week · {experience}
              </p>
              <ul className="space-y-1 pt-1">
                {preview.days.map((d) => (
                  <li key={d.name} className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{d.name}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">{d.exercises.length} exercises</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <Button size="lg" full onClick={finish}>
          {t('welcome.letsGo')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col px-6 pt-8 pb-10">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => s - 1)}
          aria-label={t('welcome.back')}
          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-ink"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: INPUT_STEPS }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i + 1 === step
                  ? 'w-8 bg-accent'
                  : i + 1 < step
                    ? 'w-4 bg-accent/60'
                    : 'w-4 bg-line'
              }`}
            />
          ))}
        </div>
        <span className="w-12 text-right text-xs font-semibold text-muted">
          {t('welcome.stepLabel', { current: step, total: INPUT_STEPS })}
        </span>
      </div>

      <div key={step} className="anim-page mt-10 flex-1">
        {step === 1 && (
          <>
            <h1 className="text-3xl font-black">{t('welcome.nameTitle')}</h1>
            <p className="mt-2 text-sm text-muted">{t('welcome.nameHint')}</p>
            <input
              type="text"
              value={name}
              autoFocus
              maxLength={30}
              autoComplete="given-name"
              autoCapitalize="words"
              placeholder={t('welcome.namePlaceholder')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') next();
              }}
              className={inputClass}
            />
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-3xl font-black">{t('welcome.bodyTitle')}</h1>
            <p className="mt-2 text-sm text-muted">{t('welcome.bodyHint')}</p>
            <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="I am">
              {SEX_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={sex === o.id}
                  onClick={() => {
                    setSex(o.id);
                    // A sensible first goal, still changeable on the next step
                    setGoal(o.id === 'male' ? 'muscle_gain' : 'shape');
                  }}
                  className={`min-h-14 rounded-2xl border text-base font-bold ${
                    sex === o.id
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="mt-2 space-y-4">
              {(
                [
                  ['welcome.age', age, setAge, 'numeric'],
                  ['welcome.height', height, setHeight, 'numeric'],
                  ['welcome.weight', weight, setWeight, 'decimal'],
                ] as const
              ).map(([labelKey, value, setter, mode]) => (
                <label key={labelKey} className="block pt-2">
                  <span className="text-sm font-bold">{t(labelKey)}</span>
                  <input
                    type="text"
                    inputMode={mode}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    className={inputClass}
                  />
                </label>
              ))}
            </div>
            {bodyTouched && !bodyValid && (
              <p className="mt-3 text-xs font-semibold text-danger">
                {t('welcome.invalid')}
              </p>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-3xl font-black">{t('welcome.goalTitle')}</h1>
            <div className="mt-6 space-y-2.5">
              {GOALS_BY_SEX[sex ?? 'other'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left ${
                    goal === g
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{goalLabel(g, sex)}</span>
                    <span className="block text-xs font-medium text-muted">{goalHint(g, sex)}</span>
                  </span>
                  {goal === g && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="text-3xl font-black">Your training</h1>
            <p className="mt-2 text-sm text-muted">This sets how hard the plan starts and how many days it has.</p>
            <div className="mt-6 space-y-2.5">
              {EXPERIENCE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setExperience(o.id)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left ${
                    experience === o.id
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{o.label}</span>
                    <span className="block text-xs font-medium text-muted">{o.hint}</span>
                  </span>
                  {experience === o.id && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
            <p className="mt-6 text-sm font-bold">Days a week you can train</p>
            <div className="mt-2 grid grid-cols-6 gap-1.5">
              {DAY_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`min-h-14 rounded-2xl border text-lg font-black ${
                    days === d
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            {days >= 6 && (
              <p className="mt-2 text-xs font-medium text-muted">
                {days === 7
                  ? 'Seven days leaves no full rest day. The last workout is light cardio and core, and every 4th week is an easier deload week.'
                  : 'Six days leaves one rest day. Sleep well and keep every 4th week as the easier deload week.'}
              </p>
            )}
          </>
        )}

        {step === 5 && (
          <>
            <h1 className="text-3xl font-black">Where do you train?</h1>
            <p className="mt-2 text-sm text-muted">
              Your plan only uses what you have. You can switch single machines on or off later in Profile.
            </p>
            <div className="mt-6 space-y-2.5">
              {GYM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setGym(p.id)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left ${
                    gym === p.id
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{p.label}</span>
                    <span className="block text-xs font-medium text-muted">{p.hint}</span>
                  </span>
                  {gym === p.id && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <Button size="lg" full disabled={!canNext} onClick={next}>
        {t('welcome.next')}
      </Button>
    </div>
  );
};
