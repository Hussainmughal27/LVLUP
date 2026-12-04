
import { LoadType, SetType, Tone, WeightUnit } from '../types/fitness';
import { messageClip } from './audio';
import hypeLinesData from '../data/hype-lines.json';

/** The voice clips say "Bro", so the text always says Bro too (never the typed name). */
const userName = (_name?: string): string => 'Bro';

export type MessageKind = 'exerciseDone' | 'workoutDone' | 'restMotivation';

interface Pools {
  clean: string[];
  spicy: string[];
  hype?: string[];
}

// {name} = the user's name, {exercise} / {session} = what they just finished.
const POOLS: Record<MessageKind, Pools> = {
  exerciseDone: {
    clean: [
      'Boom. That one\'s done, {name}.',
      'Clean work, {name}. Your future self says thanks.',
      'Done. Your muscles are filing a complaint, and you\'re ignoring it. Respect.',
      'Another exercise cooked. Aura plus one hundred.',
      'Locked in, {name}. Keep that energy.',
      'Another one down. The weights never saw it coming.',
      'Nice. The old you would have skipped that. Not you.',
      'Smooth, {name}. The next exercise is already scared.',
      'You showed up and did it. That\'s the whole game.',
      'W exercise, {name}. Keep stacking them.',
      'Strong work. Tomorrow\'s soreness is just the receipt.',
      'That\'s how it\'s done. No excuses, no shortcuts, just reps.',
      'Exercise complete. You\'re doing great, {name}.',
      'Still breathing, still lifting. Beautiful.',
    ],
    spicy: [
      'You\'re doing good, {name}. Absolute f***ing machine.',
      'Hell yeah, {name}. That exercise never stood a chance.',
      'Damn, that was clean. Now go ruin the next one.',
      'Sh*t, {name}. That was actually impressive.',
      'Another exercise murdered. Your muscles hate you. Good.',
      'Bro, you\'re a f***ing animal. Keep going.',
      'That set had no business being that easy for you, {name}.',
      'Weights are just overpriced paperweights until you destroy them. Nice work.',
      'Dead inside, strong outside. Next exercise, {name}.',
      'Fear is temporary. Gains are f***ing forever. Good sh*t.',
      'Look at you, not quitting like everyone else. Beautiful bastard.',
      'Hell yeah. Pain is just weakness leaving, and it\'s taking its sweet time.',
      'You\'re a goddamn menace, {name}. Keep it up.',
      'Somewhere a skinny version of you just cried. Good f***ing riddance.',
    ],
    hype: [
      "Huss Huss. That's one down. Keep moving.",
      "No hesitation. The next rep is yours.",
      "Target cleared. Move to the next one.",
      "You came here to work. So work.",
      "One set complete. Stay locked in.",
      "Don't slow down now. You're building something.",
      "That's how it's done. Next.",
      "Huss Huss. Stay focused.",
      "The weight went up. Your level went up.",
      "No excuses. Just execution.",
      "Rep complete. Control the next one.",
      "You're not finished. Keep going.",
      "Another challenge cleared.",
      "Good. Now do it again.",
      "The burn is temporary. Finish the set.",
      "Huss Huss. You're still in the game.",
      "One more rep. Make it count.",
      "That's progress. Don't waste it.",
      "Set cleared. Next objective.",
      "Keep your form. Keep your focus.",
      "You handled that. What's next?",
      "No panic. Stay in control.",
      "Another rep added to the record.",
      "You're getting stronger. Keep proving it.",
      "Huss Huss. Lock back in.",
      "Don't let the last rep beat you.",
      "That's a clean finish.",
      "Objective complete. Move forward.",
      "Good effort. Now raise the standard.",
      "Huss Huss. Keep that same energy.",
      "That's another one handled.",
      "You're still standing. Keep working.",
      "That was solid. Do it cleaner next time.",
      "You're making progress. Stay consistent.",
      "That's what discipline looks like.",
      "Another objective complete.",
      "One step closer to the next level.",
      "Your effort is showing. Keep going.",
      "That set is officially cleared.",
      "You earned that progress.",
      "Strong finish. That's the standard.",
      "That's another win for today.",
    ],
  },

  workoutDone: {
    clean: [
      'Workout complete, {name}. Go eat something big.',
      'Locked in and finished. That\'s a win.',
      'Another session in the bank. Rest well, {name}.',
      'You showed up and delivered. Proud of you.',
      'Session done. Eat, sleep, and let those muscles grow.',
      'That\'s the work. See you at the next one, {name}.',
      'Done and dusted. You earned that meal.',
      'Strong finish, {name}. Consistency is the real superpower.',
      'All sets done. Today\'s you beat yesterday\'s you.',
      'Cooked. The whole session, cooked. Well done.',
    ],
    spicy: [
      'Workout done, {name}. You\'re a f***ing legend.',
      'Hell yeah. Go eat like you just earned it, because you did.',
      'Damn, {name}. That session got absolutely destroyed.',
      'Done. Your muscles are wrecked and your ego is fed. Perfect.',
      'That was brutal, and you loved it. Absolute animal.',
      'Session over. Now eat a mountain and sleep like the dead.',
      'You didn\'t quit. Everyone else did. See you next time, {name}.',
      'Sh*t, {name}, that was a monster session.',
      'You\'re one hard-working bastard, and I respect it.',
      'Go home, shower, and tell no one how hard you went. Quietly f***ing deadly.',
    ],
    hype: [
      "Workout complete. Mission accomplished.",
      "You did the work. Remember that feeling.",
      "Level up isn't a slogan. It's what you just did.",
      "Session cleared. Come back stronger.",
    ],
  },

  restMotivation: {
    clean: [
      'Breathe. The next set is coming, {name}.',
      'Rest up. Your muscles are rebuilding right now.',
      'Stay locked in. The next set matters.',
      'Shake it out. You\'re doing great, {name}.',
      'Water. Breathe. Then get back under that bar.',
      'Every rep counts. Rest is part of the work.',
      'Calm mind, strong set. You\'ve got this, {name}.',
      'Recover, then go again a little harder.',
      'You\'re doing good. Don\'t let the pump fade.',
      'Almost time. Get your head in the game.',
    ],
    spicy: [
      'Breathe, {name}. Then go back and f***ing destroy it.',
      'Rest now. Suffer later. That\'s the deal.',
      'Your muscles are begging for mercy. Hell no.',
      'Put the phone down. Stay locked in, {name}.',
      'Catch your breath, champ. The next set doesn\'t care how you feel.',
      'Pain is temporary. Regret is a bitch. Go get the set.',
      'Rest. Then absolutely sh*t on the next set.',
      'You\'re doing good, {name}. Don\'t turn into a quitter now.',
      'Almost time. Hell yeah, let\'s go.',
      'Sweat now, flex later, f***ing legend.',
    ],
    hype: [
      "Rest is over. Time to move.",
      "Stay sharp. The workout isn't over.",
      "You wanted results. This is the process.",
      "One more set between you and progress.",
      "You didn't come this far to stop here.",
      "Control the weight. Don't let it control you.",
      "Focus on the rep. Nothing else.",
      "Set finished. Breathe. Reset.",
      "No shortcuts in this game.",
      "Every rep has a purpose.",
      "Huss Huss. Don't lose focus.",
      "The hard part starts now.",
      "Keep pushing. You're closer than before.",
      "Don't rush it. Make every rep count.",
      "You can rest after you finish.",
      "Good. Keep that pace.",
      "Huss Huss. Finish what you started.",
      "Stay ready. Next exercise.",
      "The session is almost complete. Don't quit.",
      "No distractions. Just the next rep.",
      "Huss Huss. Final push.",
      "You showed up. Now finish strong.",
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

type RoastTone = Exclude<Tone, 'hype'>;

const ROAST_POOLS: Record<RoastTone, string[]> = {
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

  const pool = ROAST_POOLS[tone === 'hype' ? 'clean' : tone];
  const idx = Math.floor(Math.random() * pool.length);
  const valLabel = `${attemptedValue} ${unit}`;
  const msg = pool[idx]
    .replace(/\{name\}/g, userName(name))
    .replace(/\{val\}/g, valLabel);

  if (attemptedValue > max) {
    return `${msg} (Capped at ${max} ${unit})`;
  }
  return msg;
}

const ZERO_ROAST_POOLS: Record<RoastTone, string[]> = {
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
  const pool = ZERO_ROAST_POOLS[tone === 'hype' ? 'clean' : tone];
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx]
    .replace(/\{name\}/g, userName(name))
    .replace(/\{unit\}/g, unit);
}

const ONE_REP_POOLS: Record<RoastTone, string[]> = {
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

const LOW_REP_LIGHT_POOLS: Record<RoastTone, string[]> = {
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

  const cleanUser = userName(name);
  if (reps === 1) {
    const pool = ONE_REP_POOLS[tone === 'hype' ? 'clean' : tone];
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

  const pool = LOW_REP_LIGHT_POOLS[tone === 'hype' ? 'clean' : tone];
  return pool[Math.floor(Math.random() * pool.length)]
    .replace(/\{name\}/g, cleanUser)
    .replace(/\{reps\}/g, String(reps));
}

const HYPE_PLAYED_KEY = 'lvlup_hype_played_v1';

function pickHypeMessage(kind: MessageKind): string | null {
  // Your own recorded hype voice: src/data/hype-lines.json (made by the hype matcher).
  const custom = (hypeLinesData as { text: string; clip: string }[]).map((l) => l.text);
  let all: string[];
  if (custom.length) {
    const fits =
      kind === 'workoutDone'
        ? custom.filter((l) => /complete|finish|session|workout|cleared|done|level/i.test(l))
        : custom;
    all = fits.length ? fits : custom;
  } else {
    all = POOLS[kind].hype || [];
  }
  if (!all.length) return null;
  // Prefer lines that have a recorded voice, so the text is never silent.
  const voiced = all.filter((line) => messageClip(line));
  const pool = voiced.length ? voiced : all;

  let played: string[] = [];
  try {
    const stored = JSON.parse(localStorage.getItem(HYPE_PLAYED_KEY) || '[]');
    if (Array.isArray(stored)) {
      played = stored.filter((line): line is string => typeof line === 'string');
    }
  } catch {
    played = [];
  }

  // Never repeat a line until all lines of THIS kind were used, then start over.
  let available = pool.filter((line) => !played.includes(line));
  if (!available.length) {
    played = played.filter((line) => !pool.includes(line));
    available = pool;
  }

  const selected = available[Math.floor(Math.random() * available.length)];
  played.push(selected);

  try {
    localStorage.setItem(HYPE_PLAYED_KEY, JSON.stringify(played));
  } catch {
    // Continue if localStorage is unavailable.
  }

  return selected;
}

const lastIndex: Partial<Record<MessageKind, number>> = {};

export function pickMessage(
  kind: MessageKind,
  tone: Tone,
  vars: { name?: string; exercise?: string; session?: string }
): string | null {
  if (tone === 'off') return null;

  if (tone === 'hype') {
    const message = pickHypeMessage(kind);
    if (!message) return null;

    return message
      .replace(/\{name\}/g, userName(vars.name))
      .replace(/\{exercise\}/g, vars.exercise ?? 'That exercise')
      .replace(/\{session\}/g, vars.session ?? 'Workout');
  }

  const pool = POOLS[kind][tone];
  let i = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && i === lastIndex[kind]) i = (i + 1) % pool.length;
  lastIndex[kind] = i;

  return pool[i]
    .replace(/\{name\}/g, userName(vars.name))
    .replace(/\{exercise\}/g, vars.exercise ?? 'That exercise')
    .replace(/\{session\}/g, vars.session ?? 'Workout');
}
