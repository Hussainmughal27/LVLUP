// Generates natural male-voice clips with Microsoft Edge's neural TTS (edge-tts)
// and writes public/audio/** plus src/data/audio-manifest.json.
//
//   npm run audio                 -> make everything that is missing
//   npm run audio -- --force      -> redo every clip (use after changing voice)
//   npm run audio -- --exercises  -> only exercise cues + how-to
//   npm run audio -- --messages   -> only hype lines
//
// Settings (optional environment variables):
//   TTS_VOICE  default en-US-AndrewNeural   (see: edge-tts --list-voices)
//   TTS_NAME   default Bro                  (baked into hype lines)
//   TTS_RATE   default +0%                  (e.g. -5% for slower)

import { mkdir, readFile, writeFile, access, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN = process.env.EDGE_TTS_BIN ?? 'edge-tts';
const VOICE = process.env.TTS_VOICE ?? 'en-US-AndrewNeural';
const NAME = process.env.TTS_NAME ?? 'Bro';
const RATE = process.env.TTS_RATE ?? '+0%';
const ARGS = process.argv.slice(2);
const FORCE = ARGS.includes('--force');
const DO_EX = !ARGS.includes('--messages');
const DO_MSG = !ARGS.includes('--exercises');

const exists = (p) => access(p).then(() => true, () => false);
const readJson = async (rel) => JSON.parse(await readFile(path.join(ROOT, rel), 'utf8'));

// Strong words are masked in the app text (f***ing). Say them properly in audio.
const UNMASK = [
    [/f\*+ing/gi, 'fucking'],
    [/f\*+er/gi, 'fucker'],
    [/f\*+k/gi, 'fuck'],
    [/sh\*+t/gi, 'shit'],
    [/b\*+tch/gi, 'bitch'],
];
const forSpeech = (text) =>
    UNMASK.reduce((acc, [re, word]) => acc.replace(re, word), text)
        .replace(/[×]/g, ' times ')
        .replace(/\s+/g, ' ')
        .trim();

function runTts(text, outFile) {
    return new Promise((resolve, reject) => {
        const args = ['--voice', VOICE, `--rate=${RATE}`, '--text', text, '--write-media', outFile];
        const child = spawn(BIN, args, { stdio: ['ignore', 'ignore', 'pipe'] });
        let err = '';
        child.stderr.on('data', (d) => (err += d));
        child.on('error', (e) =>
            reject(new Error(`cannot run "${BIN}": ${e.message}. Is edge-tts installed?`))
        );
        child.on('close', (code) =>
            code === 0 ? resolve() : reject(new Error(err.trim().slice(-300) || `exit ${code}`))
        );
    });
}

// Reads the hype-line pools straight out of src/utils/messages.ts
function extractPools(source) {
    const start = source.indexOf('const POOLS');
    const end = source.indexOf('\n};', start);
    if (start < 0 || end < 0) throw new Error('Could not find POOLS in messages.ts');
    const block = source.slice(start, end);
    const re = /(\w+):\s*[{[]|'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g;
    const pools = {};
    let kind = null;
    let tone = null;
    for (const m of block.matchAll(re)) {
        if (m[1]) {
            if (m[1] === 'clean' || m[1] === 'spicy' || m[1] === 'hype') tone = m[1];
            else if (m[1] !== 'POOLS') {
                kind = m[1];
                pools[kind] = { clean: [], spicy: [], hype: [] };
            }
        } else if (kind && tone) {
            const raw = m[2] ?? m[3];
            pools[kind][tone].push(raw.replace(/\\(['"\\])/g, '$1'));
        }
    }
    return pools;
}

async function main() {
    const jobs = []; // { text, rel }
    const manifest = { exercises: {}, messages: {} };

    if (DO_EX) {
        const exercises = await readJson('src/data/exercises.json');
        const media = await readJson('src/data/exercise-media.json');
        for (const ex of exercises) {
            const steps = media[ex.id]?.instructions ?? [];
            const entry = { cue: [] };
            (ex.cues ?? []).forEach((cue, i) => {
                const rel = `/audio/${ex.id}-cue-${i + 1}.mp3`;
                jobs.push({ text: cue, rel });
                entry.cue.push(rel);
            });
            if (steps.length) {
                const rel = `/audio/${ex.id}-howto.mp3`;
                jobs.push({
                    text: `${ex.name}. ${steps.map((st, i) => `Step ${i + 1}. ${st}`).join(' ')}`,
                    rel,
                });
                entry.howto = rel;
            }
            manifest.exercises[ex.id] = entry;
        }
    }

    if (DO_MSG) {
        const pools = extractPools(await readFile(path.join(ROOT, 'src/utils/messages.ts'), 'utf8'));
        let dynamic = 0;
        for (const tones of Object.values(pools)) {
            for (const lines of Object.values(tones)) {
                for (const line of lines) {
                    // Lines that mention the exercise or session change every time:
                    // they cannot be pre-recorded, so they stay text-only.
                    if (/\{exercise\}|\{session\}/.test(line)) {
                        dynamic += 1;
                        continue;
                    }
                    const text = line.replace(/\{name\}/g, NAME);
                    const hash = createHash('sha1').update(`${VOICE}|${text}`).digest('hex').slice(0, 10);
                    const rel = `/audio/msg-${hash}.mp3`;
                    jobs.push({ text, rel, message: true });
                    manifest.messages[text] = rel;
                }
            }
        }
        // Keep your own recorded hype voice (made by the hype matcher).
        try {
            const mine = await readJson('src/data/hype-lines.json');
            for (const l of mine) manifest.messages[l.text] = l.clip;
        } catch {
            // no custom hype lines
        }
        console.log(`Hype lines: ${Object.keys(manifest.messages).length} recordable, ${dynamic} text-only (they mention the exercise/session).`);
    }

    console.log(`Voice: ${VOICE}  Name: ${NAME}  Rate: ${RATE}`);
    let made = 0;
    let skipped = 0;
    const failed = [];
    const queue = [...jobs];

    async function worker() {
        while (queue.length) {
            const job = queue.shift();
            const out = path.join(ROOT, 'public', job.rel);
            if (!FORCE && (await exists(out))) {
                skipped += 1;
                continue;
            }
            await mkdir(path.dirname(out), { recursive: true });
            try {
                await runTts(forSpeech(job.text), out);
                made += 1;
                console.log(`  ok  ${job.rel}`);
            } catch (e) {
                failed.push(job.rel);
                console.log(`  FAIL ${job.rel}: ${e.message}`);
            }
        }
    }
    await Promise.all([worker(), worker(), worker()]);

    // Manifest only lists clips that really exist.
    const keep = async (rel) => exists(path.join(ROOT, 'public', rel));
    for (const [id, entry] of Object.entries(manifest.exercises)) {
        const cue = [];
        for (const rel of entry.cue) cue.push((await keep(rel)) ? rel : '');
        entry.cue = cue;
        if (entry.howto && !(await keep(entry.howto))) delete entry.howto;
        if (!cue.some(Boolean) && !entry.howto) delete manifest.exercises[id];
    }
    for (const [text, rel] of Object.entries(manifest.messages)) {
        if (!(await keep(rel))) delete manifest.messages[text];
    }

    // Keep the other half of the manifest when only one part was regenerated.
    const manifestPath = path.join(ROOT, 'src/data/audio-manifest.json');
    const old = (await exists(manifestPath)) ? JSON.parse(await readFile(manifestPath, 'utf8')) : {};
    const final = {
        exercises: DO_EX ? manifest.exercises : (old.exercises ?? {}),
        messages: DO_MSG ? manifest.messages : (old.messages ?? {}),
        events: old.events ?? {}, // fixed lines (welcome, rest...) are kept as they are
    };
    await writeFile(manifestPath, JSON.stringify(final, null, 2) + '\n');

    let bytes = 0;
    const all = [
        ...Object.values(final.exercises).flatMap((e) => [...e.cue, e.howto]),
        ...Object.values(final.messages),
        ...Object.values(final.events),
    ];
    for (const rel of all.filter(Boolean)) bytes += (await stat(path.join(ROOT, 'public', rel))).size;
    console.log(`\nDone. new: ${made}, already there: ${skipped}, failed: ${failed.length}`);
    console.log(`Clips in app: ${all.filter(Boolean).length} (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
    if (failed.length) console.log('Run again to retry the failed ones.');
}

main().catch((e) => {
    console.error('FAILED:', e.message);
    process.exit(1);
});
