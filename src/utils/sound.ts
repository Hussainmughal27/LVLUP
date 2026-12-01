// Shared Web Audio helper for the rest timer.
// One AudioContext for the whole app, unlocked on every user tap so that
// the beep still works when the timer finishes minutes later.

let ctx: AudioContext | null = null;

function getContextClass(): typeof AudioContext | undefined {
  if (typeof window === 'undefined') return undefined;
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  );
}

/** Call from any tap/click handler. Safe to call many times. */
export function unlockAudio(): void {
  try {
    if (!ctx) {
      const Ctor = getContextClass();
      if (!Ctor) return;
      ctx = new Ctor();
    }
    if (ctx.state !== 'running') {
      void ctx.resume();
    }
    // A 1-sample silent buffer fully unlocks audio on iOS Safari.
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Audio is optional; never break the workout because of it.
  }
}

/** Three short, clearly audible beeps. */
export async function playRestDoneSound(): Promise<void> {
  try {
    if (!ctx) unlockAudio();
    const c = ctx;
    if (!c) return;
    if (c.state !== 'running') {
      try {
        await c.resume();
      } catch {
        // Browser may refuse without a user gesture.
      }
    }

    const start = c.currentTime + 0.05;
    [0, 0.3, 0.6].forEach((offset, i) => {
      const t0 = start + offset;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(i === 2 ? 1320 : 990, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.7, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);

      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + 0.25);
    });
  } catch {
    // Fail silently if audio playback is blocked.
  }
}
