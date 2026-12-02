// Web Speech API wrapper for Voice Coach mode.
// Degrades silently on unsupported browsers and sanitizes masked words for TTS.

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function sanitizeForSpeech(text: string): string {
  return text
    .replace(/f\*\*\*ing/gi, 'freaking')
    .replace(/f\*\*\*/gi, 'freaking')
    .replace(/\*\*\*/g, '');
}

export function stopCoachSpeech(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors
  }
}

export function speakCoach(text: string | null | undefined, enabled: boolean): void {
  if (!enabled || !text?.trim() || !isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(sanitizeForSpeech(text));
    utter.rate = 1.04;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // Voice coach is optional; never break workout flow
  }
}
