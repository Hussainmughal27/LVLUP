// Usage: node scripts/apply-hype-map.mjs ~/Downloads/hype-lines.json
// Installs your own hype voice clips: [{ "text": "...", "clip": "/audio/hype/hype-1.mp3" }, ...]
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2];
if (!file) { console.error('Give the hype-lines.json path.'); process.exit(1); }
const raw = JSON.parse(await readFile(file.replace(/^~/, process.env.HOME ?? '~'), 'utf8'));
const lines = Array.isArray(raw) ? raw.filter((l) => l.text && l.text.trim()) : raw;
if (!Array.isArray(lines)) { console.error('That is not a hype-lines.json file.'); process.exit(1); }
const mp = path.join(ROOT, 'src/data/audio-manifest.json');
const manifest = JSON.parse(await readFile(mp, 'utf8'));
for (const [k, v] of Object.entries(manifest.messages)) if (v.startsWith('/audio/hype/')) delete manifest.messages[k];
for (const l of lines) manifest.messages[l.text] = l.clip;
await writeFile(mp, JSON.stringify(manifest, null, 2) + '\n');
await writeFile(path.join(ROOT, 'src/data/hype-lines.json'), JSON.stringify(lines, null, 2) + '\n');
console.log('Done. Your own hype lines installed:', lines.length);
