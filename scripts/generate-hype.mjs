
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outputDir = path.resolve('public/audio');
const manifestPath = path.resolve('src/data/audio-manifest.json');

const voice = process.env.TTS_VOICE || 'en-US-AndrewNeural';
const rate = process.env.TTS_RATE || '-5%';

const pools = {
    exerciseDone: {
        clean: [
            "{exercise} completed. You're doing well, {name}.",
            "Boom. {exercise} is done.",
            "{exercise} cooked. Aura +100.",
            "Locked in. {exercise} complete.",
            "{exercise} down. Keep that energy, {name}.",
            "Chha gaye, {name}. {exercise} done.",
            "Aag laga di. {exercise} complete.",
            "W set, W exercise. Next one."
        ],
        spicy: [
            "{exercise} completed. You're doing well, {name}, f***ing beast.",
            "Damn, {name}. {exercise} destroyed.",
            "{exercise}: done. Let's f***ing go.",
            "Hell yeah. {exercise} is dead.",
            "Absolute machine. {exercise} done, {name}.",
            "That {exercise} never stood a chance.",
            "Badass. Keep stacking them, {name}.",
            "Scene on hai, {name}. {exercise} done."
        ]
    },
    workoutDone: {
        clean: [
            "Locked in. {session} officially cooked.",
            "{session} complete. Proud of you, {name}.",
            "Another one in the bank. Rest well, {name}.",
            "Showed up and delivered. That is the whole game.",
            "Paisa vasool, {name}. {session} done."
        ],
        spicy: [
            "{session}: f***ing done. Beast mode, {name}.",
            "Damn, {name}. {session} destroyed.",
            "Hell yeah. Now eat and sleep like a champ.",
            "Absolute machine. See you at the next one.",
            "{session} never stood a chance, {name}."
        ]
    },
    restMotivation: {
        clean: [
            "Breathe deep, {name}. Next set is yours.",
            "Shake it out. Same energy on the next one.",
            "Stay locked in — controlled reps, full range.",
            "Hydrate and reset. {exercise} isn't ready for you.",
            "Quality over ego. Own the next set, {name}."
        ],
        spicy: [
            "Catch your breath, {name}, then go f***ing smash the next set.",
            "Don't get soft on the bench. Next set, full send.",
            "Rest up, beast. Time to bully {exercise} again.",
            "Shaking already? Good. Make the next set count, {name}.",
            "No half-assing the next one. Lock the f*** in."
        ]
    }
};

function spokenText(text) {
    return text
        .replace(/\{name\}/g, 'bro')
        .replace(/\{exercise\}/g, 'that exercise')
        .replace(/\{session\}/g, 'this workout')
        .replace(/f\*{3}ing/gi, 'fucking')
        .replace(/f\*{3}/gi, 'fuck');
}

fs.mkdirSync(outputDir, { recursive: true });

const manifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : {};

let generated = 0;
let skipped = 0;
let failed = 0;

for (const [kind, tones] of Object.entries(pools)) {
    for (const [tone, lines] of Object.entries(tones)) {
        lines.forEach((line, index) => {
            const key = `hype_${kind}_${tone}_${index + 1}`;
            const filename = `${key}.mp3`;
            const outputFile = path.join(outputDir, filename);

            if (fs.existsSync(outputFile)) {
                manifest[key] = key;
                skipped++;
                console.log(`Skipping existing: ${filename}`);
                return;
            }

            const text = spokenText(line);
            console.log(`Generating: ${filename}`);

            const result = spawnSync('edge-tts', [
                '--voice', voice,
                `--rate=${rate}`,
                '--text', text,
                '--write-media', outputFile
            ], { stdio: 'inherit' });

            if (result.status === 0 && fs.existsSync(outputFile)) {
                manifest[key] = key;
                generated++;
            } else {
                failed++;
                console.error(`Failed: ${filename}`);
            }
        });
    }
}

fs.writeFileSync(
    manifestPath,
    JSON.stringify(manifest, null, 2) + '\n'
);

console.log('\nHype audio generation finished.');
console.log(`Generated: ${generated}`);
console.log(`Skipped: ${skipped}`);
console.log(`Failed: ${failed}`);
console.log(`Voice: ${voice}`);

if (failed > 0) process.exitCode = 1;
