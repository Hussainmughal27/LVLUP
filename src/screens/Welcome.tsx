import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { BrandHero } from '../components/BrandHero';
import { Button } from '../components/ui/Button';
import { t } from '../i18n';
import { Goal, UserSettings } from '../types/fitness';
import { cleanName, LIMITS, parseBounded } from '../utils/profile';

export type ProfileInput = Pick<
  UserSettings,
  'displayName' | 'ageYears' | 'heightCm' | 'weightKg' | 'goal'
>;

interface WelcomeProps {
  initial: UserSettings;
  onComplete: (profile: ProfileInput) => void;
}

const GOALS: Goal[] = ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'];
const INPUT_STEPS = 3;

const inputClass =
  'mt-2 min-h-14 w-full rounded-2xl border border-line bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none';

export const Welcome: React.FC<WelcomeProps> = ({ initial, onComplete }) => {
  // 0 intro, 1 name, 2 body, 3 goal, 4 welcome
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial.displayName);
  const [age, setAge] = useState(initial.ageYears?.toString() ?? '');
  const [height, setHeight] = useState(initial.heightCm?.toString() ?? '');
  const [weight, setWeight] = useState(initial.weightKg?.toString() ?? '');
  const [goal, setGoal] = useState<Goal>(initial.goal);

  const cleanedName = cleanName(name);
  const ageNum = parseBounded(age, LIMITS.age);
  const heightNum = parseBounded(height, LIMITS.height);
  const weightNum = parseBounded(weight, LIMITS.weight);

  const bodyTouched = age !== '' || height !== '' || weight !== '';
  const bodyValid = ageNum !== null && heightNum !== null && weightNum !== null;

  const canNext =
    step === 1 ? cleanedName.length > 0 : step === 2 ? bodyValid : true;

  const next = () => {
    if (canNext) setStep((s) => Math.min(4, s + 1));
  };

  const finish = () =>
    onComplete({
      displayName: cleanedName,
      ageYears: ageNum,
      heightCm: heightNum,
      weightKg: weightNum,
      goal,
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

  if (step === 4) {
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
          <p className="mt-5 rounded-2xl border border-line bg-surface p-4 text-sm font-semibold">
            {t(`goalLines.${goal}`)}
          </p>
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
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`flex min-h-14 w-full items-center justify-between rounded-2xl border px-4 text-left text-base font-bold ${
                    goal === g
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  {t(`goals.${g}`)}
                  {goal === g && <Check className="h-5 w-5" />}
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
