// Downloads 2-frame images + instructions from Free Exercise DB (Unlicense)
// for the exercises in src/data/exercises.json.
//
//   npm run media             -> fetch (skips files that already exist)
//   npm run media -- --force  -> re-download everything
//
// Fix a wrong or missing match by setting "dbId" (or better "search" words)
// in scripts/media-map.json, then run again with --force.

import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_URL =
  process.env.MEDIA_DB_URL ??
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
// Image paths in the database are prefixed with the repo's exercises/ folder.
// dist/exercises/ is kept as a fallback in case the layout ever changes.
const IMG_BASES = (
  process.env.MEDIA_IMG_BASES ??
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/,https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises/'
).split(',');
const ARGS = process.argv.slice(2);
const FORCE = ARGS.includes('--force');
const FIND_AT = ARGS.indexOf('--find');

const exists = (p) => access(p).then(() => true, () => false);
const norm = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function rank(db, words) {
  // every search word must appear; fewer extra words in the name = better
  return db
    .map((e) => {
      const name = norm(e.name);
      const nameWords = name.split(' ');
      const hit = words.every((w) => name.includes(w));
      return { e, hit, extra: nameWords.length - words.length };
    })
    .filter((r) => r.hit)
    .sort((a, b) => a.extra - b.extra || a.e.name.length - b.e.name.length);
}

async function download(imagePath, dest) {
  if (!FORCE && (await exists(dest))) return 'skipped';
  let lastError = 'no base url';
  for (const base of IMG_BASES) {
    const url = base + imagePath;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        lastError = `${res.status} ${url}`;
        continue;
      }
      await writeFile(dest, Buffer.from(await res.arrayBuffer()));
      return 'ok';
    } catch (err) {
      lastError = `${err.message} ${url}`;
    }
  }
  throw new Error(lastError);
}

async function main() {
  const ours = JSON.parse(
    await readFile(path.join(ROOT, 'src/data/exercises.json'), 'utf8')
  );
  const map = JSON.parse(
    await readFile(path.join(ROOT, 'scripts/media-map.json'), 'utf8')
  );

  console.log('Downloading exercise database...');
  const res = await fetch(DB_URL);
  if (!res.ok) throw new Error(`Could not fetch database: ${res.status}`);
  const db = await res.json();
  console.log(`Database loaded: ${db.length} exercises\n`);

  if (FIND_AT !== -1) {
    const words = norm(ARGS.slice(FIND_AT + 1).join(' ')).split(' ').filter(Boolean);
    const found = rank(db, words).slice(0, 30);
    console.log(`Exercises containing: ${words.join(' + ')}`);
    found.forEach((r) => console.log(`   ${r.e.name}   -> dbId: ${r.e.id}`));
    if (found.length === 0) console.log('   none');
    return;
  }

  const out = {};
  const report = [];
  const unmatched = [];

  for (const ex of ours) {
    const cfg = map[ex.id] ?? { dbId: null, search: ex.name };
    let entry = null;
    let how = '';

    if (cfg.dbId) {
      entry = db.find((e) => e.id === cfg.dbId) ?? null;
      how = 'dbId';
    } else {
      const words = norm(cfg.search || ex.name).split(' ');
      const ranked = rank(db, words);
      console.log(`${ex.id}  (search: "${cfg.search}")`);
      ranked.slice(0, 3).forEach((r, i) =>
        console.log(`   candidate ${i + 1}: ${r.e.name}  [${r.e.id}]`)
      );
      if (ranked.length === 0) {
        const partial = db
          .map((e) => ({ e, n: words.filter((w) => norm(e.name).includes(w)).length }))
          .filter((x) => x.n > 0)
          .sort((a, b) => b.n - a.n)
          .slice(0, 5);
        console.log('   no exact candidates. Closest by partial match:');
        partial.forEach((x) => console.log(`      ${x.e.name}  [${x.e.id}]`));
      }
      // accept only a clear winner: best has strictly fewer extra words
      if (
        ranked.length === 1 ||
        (ranked.length > 1 && ranked[0].extra < ranked[1].extra)
      ) {
        entry = ranked[0].e;
        how = 'search';
      } else if (ranked.length > 1) {
        entry = ranked[0].e; // tie: take the shortest name but flag it
        how = 'search (ambiguous, please check)';
      }
    }

    if (!entry) {
      unmatched.push(ex.id);
      report.push({ id: ex.id, match: 'UNMATCHED', frames: 0 });
      continue;
    }

    const images = (entry.images ?? []).slice(0, 2);
    const dir = path.join(ROOT, 'public/media/exercises', ex.id);
    await mkdir(dir, { recursive: true });

    const frames = [];
    for (let i = 0; i < images.length; i++) {
      const dest = path.join(dir, `${i}.jpg`);
      try {
        await download(images[i], dest);
        frames.push(`/media/exercises/${ex.id}/${i}.jpg`);
      } catch (err) {
        console.log(`   ! image failed: ${err.message}`);
      }
    }

    out[ex.id] = {
      dbId: entry.id,
      dbName: entry.name,
      frames,
      instructions: Array.isArray(entry.instructions) ? entry.instructions : [],
    };
    report.push({ id: ex.id, match: `${entry.name} [${how}]`, frames: frames.length });
  }

  await writeFile(
    path.join(ROOT, 'src/data/exercise-media.json'),
    JSON.stringify(out, null, 2) + '\n'
  );

  console.log('\n===== REPORT =====');
  for (const r of report) {
    console.log(`${r.id.padEnd(28)} ${String(r.frames)} frame(s)  ${r.match}`);
  }
  if (unmatched.length) {
    console.log(`\nUNMATCHED (${unmatched.length}): ${unmatched.join(', ')}`);
    console.log('Set "dbId" or better "search" words in scripts/media-map.json, then run with --force.');
  }
  console.log('\nNext: open public/media/exercises/ and check each picture shows the right exercise.');
}

main().catch((err) => {
  console.error('FAILED:', err.message);
  process.exit(1);
});
