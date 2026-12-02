import { LoadType, SetType, Tone, WeightUnit } from '../types/fitness';

export type MessageKind = 'exerciseDone' | 'workoutDone' | 'restMotivation';

interface Pools {
  clean: string[];
  spicy: string[];
}

// {name} = the user's name, {exercise} / {session} = what they just finished.
// Spicy lines keep strong words masked with asterisks.
const POOLS: Record<MessageKind, Pools> = {
  exerciseDone: {
    clean: [
      '{exercise} completed. You\'re doing well, {name}.',
      'Boom. {exercise} is done.',
      '{exercise} cooked. Aura +100.',
      'Locked in. {exercise} complete.',
      '{exercise} down. Keep that energy, {name}.',
      'Chha gaye, {name}. {exercise} done.',
      'Aag laga di. {exercise} complete.',
      'W set, W exercise. Next one.',
    ],
    spicy: [
      '{exercise} completed. You\'re doing well, {name}, f***ing beast.',
      'Damn, {name}. {exercise} destroyed.',
      '{exercise}: done. Let\'s f***ing go.',
      'Hell yeah. {exercise} is dead.',
      'Absolute machine. {exercise} done, {name}.',
      'That {exercise} never stood a chance.',
      'Badass. Keep stacking them, {name}.',
      'Scene on hai, {name}. {exercise} done.',
    ],
  },
  workoutDone: {
    clean: [
      'Locked in. {session} officially cooked.',
      '{session} complete. Proud of you, {name}.',
      'Another one in the bank. Rest well, {name}.',
      'Showed up and delivered. That is the whole game.',
      'Paisa vasool, {name}. {session} done.',
    ],
    spicy: [
      '{session}: f***ing done. Beast mode, {name}.',
      'Damn, {name}. {session} destroyed.',
      'Hell yeah. Now eat and sleep like a champ.',
      'Absolute machine. See you at the next one.',
      '{session} never stood a chance, {name}.',
    ],
  },
  restMotivation: {
    clean: [
      'Breathe deep, {name}. Next set is yours.',
      'Shake it out. Same energy on the next one.',
      'Stay locked in — controlled reps, full range.',
      'Hydrate and reset. {exercise} isn\'t ready for you.',
      'Quality over ego. Own the next set, {name}.',
    ],
    spicy: [
      'Catch your breath, {name}, then go f***ing smash the next set.',
      'Don\'t get soft on the bench. Next set, full send.',
      'Rest up, beast. Time to bully {exercise} again.',
      'Shaking already? Good. Make the next set count, {name}.',
      'No half-assing the next one. Lock the f*** in.',
    ],
  },
};

export type InputFieldKind = 'weight' | 'reps' | 'seconds';

export const INPUT_LIMITS: Record<
  InputFieldKind,
  { softMax: number; max: number; unit: string }
> = {
  weight: { softMax: 250, max: 500, unit: 'kg' },
  reps: { softMax: 50, max: 100, unit: 'reps' },
  seconds: { softMax: 300, max: 600, unit: 's' },
};

const ROAST_POOLS: Record<Tone, string[]> = {
  spicy: [
    'Are you a f***ing machine, {name}?! {val}?! Enter real numbers.',
    '{val}?! Bro thinks he\'s a hydraulic press. Put the real numbers in.',
    'Calm down, Hercules — {val} isn\'t fooling anyone. Enter correct info.',
  ],
  clean: [
    'Whoa, {val} looks superhuman, {name} — please enter realistic numbers.',
    '{val} seems off. Double-check and enter accurate workout info.',
  ],
  off: [
    '{val} looks unusually high — please double-check and enter accurate numbers.',
  ],
};

export function pickInputRoast(
  kind: InputFieldKind,
  attemptedValue: number,
  tone: Tone,
  name?: string,
  weightUnit: WeightUnit = 'kg'
): string | null {
  const base = INPUT_LIMITS[kind];
  const isLbs = kind === 'weight' && weightUnit === 'lbs';
  const softMax = isLbs ? 550 : base.softMax;
  const max = isLbs ? 1100 : base.max;
  const unit = kind === 'weight' ? weightUnit : base.unit;
  if (attemptedValue <= softMax) return null;

  const pool = ROAST_POOLS[tone];
  const idx = Math.floor(Math.random() * pool.length);
  const valLabel = `${attemptedValue} ${unit}`;
  const msg = pool[idx]
    .replace(/\{name\}/g, name?.trim() || 'champ')
    .replace(/\{val\}/g, valLabel);

  if (attemptedValue > max) {
    return `${msg} (Capped at ${max} ${unit})`;
  }
  return msg;
}

const ZERO_ROAST_POOLS: Record<Tone, string[]> = {
  spicy: [
    '0 {unit}, {name}?! Did you just stare at the weights?',
    'Zero {unit}?! Bro didn\'t even lift a finger. Put real numbers in.',
    'Nice air reps, {name}. Enter at least 1 {unit} to log this set.',
  ],
  clean: [
    '0 {unit} can\'t be logged, {name} — enter at least 1.',
    'Please enter at least 1 {unit} before starting or logging.',
  ],
  off: ['Enter at least 1 {unit} to continue.'],
};

export function pickZeroRoast(
  kind: InputFieldKind,
  tone: Tone,
  name?: string
): string {
  const unit = kind === 'seconds' ? 'sec' : kind === 'weight' ? 'weight' : 'reps';
  const pool = ZERO_ROAST_POOLS[tone];
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx]
    .replace(/\{name\}/g, name?.trim() || 'champ')
    .replace(/\{unit\}/g, unit);
}

const ONE_REP_POOLS: Record<Tone, string[]> = {
  spicy: [
    '1 rep, {name}?! Was that a warm-up blink? Push f***ing harder.',
    'Just 1 rep?! Bro unpacked the bar for a single sneeze. Add more reps!',
  ],
  clean: [
    '1 rep only, {name}? Make sure you\'re pushing a real working set.',
    'Single rep logged — unless it\'s a max attempt, aim higher next set!',
  ],
  off: ['Only 1 rep entered — aim higher unless testing a max.'],
};

const LOW_REP_LIGHT_POOLS: Record<Tone, string[]> = {
  spicy: [
    'Only {reps} reps at light weight, {name}?! Don\'t stop early — push the f***ing set!',
    '{reps} reps on that weight? Come on {name}, you\'ve got way more in the tank!',
    'Quit sandbagging, {name}! {reps} reps on normal weight isn\'t gonna build anything.',
  ],
  clean: [
    'Only {reps} reps at this weight, {name}? Try pushing closer to your target reps.',
    '{reps} reps feels light for this load — challenge yourself on the next set!',
  ],
  off: ['Low reps on a moderate weight — push closer to your rep target.'],
};

export function pickLowRepRoast(opts: {
  reps: number;
  weightKg: number;
  loadType: LoadType;
  setType?: SetType;
  tone: Tone;
  name?: string;
}): string | null {
  const { reps, weightKg, loadType, setType, tone, name } = opts;
  if (loadType === 'time' || setType === 'warmup' || reps <= 0 || reps > 6) {
    return null;
  }

  const cleanUser = name?.trim() || 'champ';
  if (reps === 1) {
    const pool = ONE_REP_POOLS[tone];
    return pool[Math.floor(Math.random() * pool.length)].replace(
      /\{name\}/g,
      cleanUser
    );
  }

  // Heavy weight (60+ kg) at 2-4 reps or 40+ kg at 5-6 reps is valid strength work.
  if (loadType === 'weight') {
    if (reps <= 4 && weightKg >= 60) return null;
    if (reps >= 5 && weightKg >= 40) return null;
  }

  const pool = LOW_REP_LIGHT_POOLS[tone];
  return pool[Math.floor(Math.random() * pool.length)]
    .replace(/\{name\}/g, cleanUser)
    .replace(/\{reps\}/g, String(reps));
}

const lastIndex: Partial<Record<MessageKind, number>> = {};

export function pickMessage(
  kind: MessageKind,
  tone: Tone,
  vars: { name?: string; exercise?: string; session?: string }
): string | null {
  if (tone === 'off') return null;
  const pool = POOLS[kind][tone];
  let i = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && i === lastIndex[kind]) i = (i + 1) % pool.length;
  lastIndex[kind] = i;

  return pool[i]
    .replace(/\{name\}/g, vars.name?.trim() || 'champ')
    .replace(/\{exercise\}/g, vars.exercise ?? 'That exercise')
    .replace(/\{session\}/g, vars.session ?? 'Workout');
}
