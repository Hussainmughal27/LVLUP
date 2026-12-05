// Adds Block 2 (Build) and Block 3 (Aesthetic) plans, deload weeks, and the new Plan screen.
//   node scripts/apply-block2.mjs
// It only touches the parts it needs, so your other changes stay. Safe to run twice.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = (rel) => path.join(ROOT, rel);
const read = (rel) => readFile(file(rel), 'utf8');
const results = [];

function rep(src, oldText, newText, label) {
  if (!src.includes(oldText)) throw new Error(`could not find: ${label}`);
  return src.replace(oldText, newText);
}
async function patch(rel, marker, fn) {
  try {
    const src = await read(rel);
    if (src.includes(marker)) return results.push(`skip  ${rel} (already done)`);
    await writeFile(file(rel), fn(src));
    results.push(`OK    ${rel}`);
  } catch (e) {
    results.push(`FAIL  ${rel}: ${e.message}`);
  }
}

// 1) plan.json: the days of Block 2 and 3
try {
  const plan = JSON.parse(await read('src/data/plan.json'));
  const days = JSON.parse(await read('scripts/block-plans.json'));
  for (const b of plan.blocks) if (days[b.id]) b.days = days[b.id];
  await writeFile(file('src/data/plan.json'), JSON.stringify(plan, null, 2) + '\n');
  results.push('OK    src/data/plan.json');
} catch (e) {
  results.push(`FAIL  src/data/plan.json: ${e.message}`);
}

// 2) types
await patch('src/types/fitness.ts', 'days?: Record<string, PlannedExercise[]>', (s) =>
  rep(
    s,
    '  weeks: [number, number];\n}',
    '  weeks: [number, number];\n  // Sessions of this block. Blocks without their own days use the default plan days.\n  days?: Record<string, PlannedExercise[]>;\n}',
    'TrainingBlock'
  )
);

// 3) helpers
await patch('src/utils/planHelpers.ts', 'export function getBlockForWeek', (s) => {
  const a = s.indexOf('export function getSessionKeys(): string[] {');
  const b = s.indexOf('function toISO(d: Date): string {');
  if (a < 0 || b < 0 || b < a) throw new Error('could not find the plan helper functions');
  const old = s.slice(a, b);
  const names = [...old.matchAll(/export function (\w+)/g)].map((m) => m[1]);
  const allowed = ['getSessionKeys', 'countPlannedSets', 'estimateSessionMinutes'];
  if (names.some((n) => !allowed.includes(n))) {
    throw new Error(`unexpected functions in that part (${names.join(', ')}); not touching it`);
  }
  const block = `export function getSessionKeys(): string[] {
  return Object.keys(PLAN.days);
}

const clampWeek = (week: number): number => Math.min(Math.max(week, 1), 24);

export function getBlockForWeek(week: number): TrainingBlock {
  const w = clampWeek(week);
  return PLAN.blocks.find((b) => w >= b.weeks[0] && w <= b.weeks[1]) ?? PLAN.blocks[0];
}

/** Sessions of a block (blocks without their own days use the default plan). */
export function getBlockDays(block: TrainingBlock): Record<string, PlannedExercise[]> {
  return block.days ?? PLAN.days;
}

/** The last week of every block is a deload: easier, so the body can recover. */
export function isDeloadWeek(week: number): boolean {
  const w = clampWeek(week);
  return w === getBlockForWeek(w).weeks[1];
}

/** What to do for a session in a given week (half the sets in a deload week). */
export function getSessionPlan(sessionKey: string, week: number): PlannedExercise[] {
  const base = getBlockDays(getBlockForWeek(week))[sessionKey] ?? [];
  if (!isDeloadWeek(week)) return base;
  return base.map((item) => ({ ...item, sets: Math.max(1, Math.round(item.sets / 2)) }));
}

/** About 10% lighter, rounded to the nearest 2.5 kg. */
export function deloadWeightKg(kg: number): number {
  return Math.round((kg * 0.9) / 2.5) * 2.5;
}

export function countPlannedSets(sessionKey: string, week = 1): number {
  return getSessionPlan(sessionKey, week).reduce((acc, item) => acc + item.sets, 0);
}

/** Rough duration: ~45s of work per set plus the rest timer, rounded to 5 min. */
export function estimateSessionMinutes(
  sessionKey: string,
  restSeconds: number,
  week = 1
): number {
  const seconds = countPlannedSets(sessionKey, week) * (45 + restSeconds);
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

`;
  let out = s.slice(0, a) + block + s.slice(b);
  if (!/\bPlannedExercise\b[,\s]/.test(out.slice(0, out.indexOf('export const EXERCISES')))) {
    out = rep(out, '  TrainingBlock,\n', '  PlannedExercise,\n  TrainingBlock,\n', 'import');
  }
  return out;
});

// 4) workout picker
await patch('src/components/WorkoutPickerSheet.tsx', 'week: number;', (s) => {
  let o = rep(s, '  restSeconds: number;\n', '  restSeconds: number;\n  week: number;\n', 'props');
  o = rep(o, '  restSeconds,\n', '  restSeconds,\n  week,\n', 'destructure');
  o = rep(o, '(PLAN.days[key] ?? []).length', 'getSessionPlan(key, week).length', 'exercise count');
  o = rep(o, 'countPlannedSets(key)', 'countPlannedSets(key, week)', 'sets');
  o = rep(o, 'estimateSessionMinutes(key, restSeconds)', 'estimateSessionMinutes(key, restSeconds, week)', 'minutes');
  o = rep(o, '  getSessionKeys,\n', '  getSessionKeys,\n  getSessionPlan,\n', 'import');
  if (!/PLAN[.\[]/.test(o.replace(/import[\s\S]*?from '\.\.\/utils\/planHelpers';/, ''))) o = o.replace('  PLAN,\n', '');
  return o;
});

// 5) Home
await patch('src/screens/Home.tsx', 'isDeloadWeek', (s) => {
  const a = s.indexOf('  const todaySessionKey = PLAN.week_template[getTodayWeekdayKey(now)];');
  const b = s.indexOf('  const week = getWeekDates(now);');
  if (a < 0 || b < a) throw new Error('could not find the "today" block');
  let o = s.slice(0, a) + `  const { weekNumber, isPreStart, currentBlock } = getProgramProgress(
    settings.startDate,
    now
  );
  const deload = isDeloadWeek(weekNumber);
  const todaySessionKey = PLAN.week_template[getTodayWeekdayKey(now)];
  const isRestDay = todaySessionKey === 'rest';
  const planned = isRestDay ? [] : getSessionPlan(todaySessionKey, weekNumber);
  const totalSets = planned.reduce((acc, item) => acc + item.sets, 0);
  const minutes = isRestDay
    ? 0
    : estimateSessionMinutes(todaySessionKey, settings.restSeconds, weekNumber);

` + s.slice(b);
  o = o.replace('  countPlannedSets,\n', '');
  o = rep(o, '  getProgramProgress,\n', '  getProgramProgress,\n  getSessionPlan,\n  isDeloadWeek,\n', 'import');
  o = rep(
    o,
    ": t('home.weekChip', { week: weekNumber, block: currentBlock.name })}",
    ": t('home.weekChip', { week: weekNumber, block: currentBlock.name }) +\n              (deload ? ` · ${t('home.deload')}` : '')}",
    'week chip'
  );
  o = rep(o, '        restSeconds={settings.restSeconds}\n        onClose', '        restSeconds={settings.restSeconds}\n        week={weekNumber}\n        onClose', 'picker prop');
  const m = o.match(/\{t\('home\.meta', \{\s*exercises: planned\.length,\s*sets: totalSets,\s*minutes,\s*\}\)\}\s*<\/p>/);
  if (!m) throw new Error('could not find the meta line');
  const at = m.index + m[0].length;
  o = o.slice(0, at) + "\n            {deload && (\n              <p className=\"mt-1 text-xs font-semibold text-accent\">\n                {t('home.deloadNote')}\n              </p>\n            )}" + o.slice(at);
  return o;
});

// 6) App: start a workout from the right block, lighter weights in a deload week
await patch('src/App.tsx', 'deloadWeightKg', (s) => {
  let o = rep(
    s,
    "      const planned = PLAN.days[sessionKey];\n      const { weekNumber } = getProgramProgress(settings.startDate, today);\n",
    "      const { weekNumber } = getProgramProgress(settings.startDate, today);\n      const planned = getSessionPlan(sessionKey, weekNumber);\n      const deload = isDeloadWeek(weekNumber);\n",
    'planned'
  );
  o = rep(
    o,
    '              weightKg: ref?.weightKg ?? 0,',
    "              weightKg:\n                deload && getExerciseLoadType(meta) === 'weight'\n                  ? deloadWeightKg(ref?.weightKg ?? 0)\n                  : (ref?.weightKg ?? 0),",
    'weight'
  );
  return rep(o, '  getProgramProgress,\n', '  deloadWeightKg,\n  getProgramProgress,\n  getSessionPlan,\n  isDeloadWeek,\n', 'import');
});

// 7) texts
try {
  const p = 'src/i18n/en.json';
  const d = JSON.parse(await read(p));
  d.home = { ...d.home, deload: 'Deload', deloadNote: 'Deload week: half the sets and lighter weights. Recover and come back stronger.' };
  d.plan = {
    ...d.plan,
    subtitle: '24 weeks · 3 blocks',
    deloadNote: 'Week {week} of this block is a deload: half the sets and about 10% lighter weights.',
    youAreHere: 'You are in week {week}.',
    weeklySets: 'Weekly sets by muscle',
    focus: {
      foundation: 'Learn the lifts and build your base. Moderate volume, clean form.',
      build: 'More volume and heavier barbell work: bench, rows, pull-ups and hip thrusts join the plan.',
      aesthetic: 'Specialization for the physique: side delts, upper chest, back width and arms.',
    },
  };
  await writeFile(file(p), JSON.stringify(d, null, 2) + '\n');
  results.push(`OK    ${p}`);
} catch (e) {
  results.push(`FAIL  src/i18n/en.json: ${e.message}`);
}

// 8) Plan screen
try {
  const rel = 'src/screens/Plan.tsx';
  if ((await read(rel)).includes('getBlockDays')) {
    results.push(`skip  ${rel} (already done)`);
  } else {
    await writeFile(file(rel), await read('scripts/Plan.new.tsx'));
    results.push(`OK    ${rel} (new design)`);
  }
} catch (e) {
  results.push(`FAIL  src/screens/Plan.tsx: ${e.message}`);
}

console.log(results.join('\n'));
if (results.some((r) => r.startsWith('FAIL'))) {
  console.log('\nSome parts could not be applied. Send me this output.');
  process.exitCode = 1;
} else {
  console.log('\nDone. Now run: npm run build');
}
