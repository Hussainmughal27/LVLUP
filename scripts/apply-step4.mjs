// Adds the streak card, sick-day mode and the weekly backup reminder.
//   node scripts/apply-step4.mjs
// It only touches the parts it needs, so your other changes stay. Safe to run twice.
import { copyFile, readFile, writeFile } from 'node:fs/promises';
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

// 1) new files
for (const [from, to] of [
  ['streak.ts', 'src/utils/streak.ts'],
  ['backup.ts', 'src/utils/backup.ts'],
  ['StreakCard.tsx', 'src/components/StreakCard.tsx'],
  ['SickSheet.tsx', 'src/components/SickSheet.tsx'],
  ['BackupReminder.tsx', 'src/components/BackupReminder.tsx'],
]) {
  try {
    await copyFile(file(`scripts/step4/${from}`), file(to));
    results.push(`OK    ${to}`);
  } catch (e) {
    results.push(`FAIL  ${to}: ${e.message}`);
  }
}

// 2) settings: sick days + last backup time
await patch('src/types/fitness.ts', 'sickDays: string[]', (s) => {
  const a = s.indexOf('export interface UserSettings');
  const b = s.indexOf('  onboarded: boolean;', a);
  if (a < 0 || b < 0) throw new Error('could not find UserSettings');
  const at = b + '  onboarded: boolean;'.length;
  return (
    s.slice(0, at) +
    '\n  // Days marked as sick: they never break the streak\n  sickDays: string[];\n  lastBackupAt: number | null;' +
    s.slice(at)
  );
});

await patch('src/storage/index.ts', 'sickDays:', (s) =>
  rep(
    s,
    '    onboarded: raw?.onboarded === true,',
    `    onboarded: raw?.onboarded === true,
    sickDays: Array.isArray(raw?.sickDays)
      ? (raw?.sickDays ?? []).filter((d): d is string => typeof d === 'string')
      : [],
    lastBackupAt: typeof raw?.lastBackupAt === 'number' ? raw.lastBackupAt : null,`,
    'onboarded line in normalizeSettings'
  )
);

// 3) Home
await patch('src/screens/Home.tsx', 'StreakCard', (s) => {
  let o = rep(
    s,
    "import { Card, SectionTitle } from '../components/ui/Card';",
    `import { BackupReminder } from '../components/BackupReminder';
import { SickSheet } from '../components/SickSheet';
import { StreakCard } from '../components/StreakCard';
import { Card, SectionTitle } from '../components/ui/Card';
import { getLocalDateISO } from '../storage';
import { downloadBackup } from '../utils/backup';
import { computeStreak } from '../utils/streak';`,
    'Card import'
  );
  o = rep(
    o,
    '  onStartWorkout: (sessionKey?: string) => void;\n}',
    '  onStartWorkout: (sessionKey?: string) => void;\n  onUpdateSettings: (patch: Partial<UserSettings>) => void;\n}',
    'props'
  );
  if (!/\n  onStartWorkout,\n\}\) => \{/.test(o)) throw new Error('could not find the Home arguments');
  o = o.replace(/\n  onStartWorkout,\n\}\) => \{/, '\n  onStartWorkout,\n  onUpdateSettings,\n}) => {');
  o = rep(
    o,
    '  const [pickerOpen, setPickerOpen] = useState(false);',
    `  const [pickerOpen, setPickerOpen] = useState(false);
  const [sickOpen, setSickOpen] = useState(false);

  const streakToday = getLocalDateISO();
  const streak = computeStreak({
    startDate: settings.startDate,
    sessions,
    sickDays: settings.sickDays,
    template: PLAN.week_template,
  });
  let sickInRow = 1; // today plus the sick days right before it
  for (let i = 1; i <= 30; i += 1) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    if (!settings.sickDays.includes(getLocalDateISO(day))) break;
    sickInRow += 1;
  }
  const markSick = () => {
    onUpdateSettings({ sickDays: [...settings.sickDays, streakToday] });
    setSickOpen(false);
  };
  const undoSick = () =>
    onUpdateSettings({ sickDays: settings.sickDays.filter((d) => d !== streakToday) });
  const backupNow = async () => {
    await downloadBackup();
    onUpdateSettings({ lastBackupAt: Date.now() });
  };`,
    'state'
  );
  o = rep(
    o,
    '      {/* Today hero */}',
    '      <StreakCard\n        streak={streak}\n        onSick={() => setSickOpen(true)}\n        onUndoSick={undoSick}\n      />\n\n      {/* Today hero */}',
    'today hero marker'
  );
  o = rep(
    o,
    '      {/* This week */}',
    '      <BackupReminder\n        lastBackupAt={settings.lastBackupAt}\n        completedCount={completed.length}\n        onBackup={() => void backupNow()}\n      />\n\n      {/* This week */}',
    'this week marker'
  );
  return rep(
    o,
    '      <WorkoutPickerSheet',
    '      <SickSheet\n        open={sickOpen}\n        daysInRow={sickInRow}\n        onConfirm={markSick}\n        onClose={() => setSickOpen(false)}\n      />\n\n      <WorkoutPickerSheet',
    'picker'
  );
});

// 4) App
await patch('src/App.tsx', 'onUpdateSettings', (s) =>
  rep(
    s,
    'onStartWorkout={handleStartWorkout}',
    'onStartWorkout={handleStartWorkout}\n                onUpdateSettings={(patch) => void saveSettings({ ...settings, ...patch })}',
    'Home props'
  )
);

// 5) Profile: exporting there also resets the reminder
await patch('src/screens/Profile.tsx', 'lastBackupAt', (s) => {
  let o = rep(s, "        | 'tone'\n", "        | 'tone'\n        | 'lastBackupAt'\n", 'settings list');
  o = rep(o, '      URL.revokeObjectURL(url);', '      URL.revokeObjectURL(url);\n      onUpdateProfile({ lastBackupAt: Date.now() });', 'export');
  return o;
});

// 6) texts
try {
  const p = 'src/i18n/en.json';
  const d = JSON.parse(await read(p));
  d.streak = {
    unit: 'workouts in a row',
    best: 'Best {count}',
    sickButton: 'Not feeling well?',
    undoSick: 'Undo sick day',
    status: {
      new: 'Finish your first workout to start a streak.',
      active: 'Keep it going. Train today to add one.',
      doneToday: 'Done for today. Your streak is safe.',
      paused: 'Streak paused. Train today to keep it alive.',
      broken: 'Streak ended. Today is a fresh start.',
      sick: 'Sick day. Your streak is safe. Rest up.',
    },
  };
  d.sick = {
    title: 'Not feeling well?',
    body: 'Rest is part of training. A sick day keeps your streak safe, so you can come back when you are ready.',
    tipWater: 'Drink water, eat properly and sleep early.',
    tipWalk: 'A light walk is fine if you feel okay.',
    safety:
      'If you have a fever, chest pain, dizziness or a sharp pain, do not train and see a doctor. This app is not medical advice.',
    longNote: 'Still unwell after 3 days? Please see a doctor.',
    confirm: 'Mark today as a sick day',
    cancel: 'Cancel',
  };
  d.backup = {
    title: 'Back up your data',
    never: 'You have not backed up yet. If the browser data is cleared, your workouts are gone.',
    ago: 'Last backup {days} days ago.',
    button: 'Back up now',
  };
  await writeFile(file(p), JSON.stringify(d, null, 2) + '\n');
  results.push(`OK    ${p}`);
} catch (e) {
  results.push(`FAIL  src/i18n/en.json: ${e.message}`);
}

console.log(results.join('\n'));
if (results.some((r) => r.startsWith('FAIL'))) {
  console.log('\nSome parts could not be applied. Send me this output.');
  process.exitCode = 1;
} else {
  console.log('\nDone. Now run: npm run build');
}
