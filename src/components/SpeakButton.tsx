import React, { useEffect, useMemo, useSyncExternalStore } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { t } from '../i18n';
import {
  getPlayingKey,
  stopClip,
  subscribeAudio,
  toggleClips,
  warmClip,
} from '../utils/audio';

interface SpeakButtonProps {
  /** Clips are played one after another. Missing ones are skipped. */
  clips: (string | undefined)[];
  size?: 'md' | 'lg';
  className?: string;
}

/** One speaker icon: tap to listen, tap again to stop. Hidden if nothing is recorded. */
export const SpeakButton: React.FC<SpeakButtonProps> = ({
  clips,
  size = 'md',
  className = '',
}) => {
  const srcs = useMemo(() => clips.filter((c): c is string => !!c), [clips.join('|')]);
  const key = srcs.join('|');
  const playingNow = useSyncExternalStore(subscribeAudio, getPlayingKey, () => null);
  const on = key !== '' && playingNow === key;

  useEffect(() => {
    srcs.forEach(warmClip);
    return () => {
      if (key && getPlayingKey() === key) stopClip();
    };
  }, [key, srcs]);

  if (!srcs.length) return null;

  return (
    <button
      type="button"
      aria-label={on ? t('audio.stop') : t('audio.play')}
      aria-pressed={on}
      onClick={() => toggleClips(key, srcs)}
      className={`flex shrink-0 items-center justify-center rounded-2xl border transition-colors ${
        size === 'lg' ? 'h-12 w-12' : 'h-10 w-10'
      } ${
        on
          ? 'border-accent bg-accent text-accent-ink'
          : 'border-line bg-bg text-accent active:bg-elevated'
      } ${className}`}
    >
      {on ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-5 w-5" />}
    </button>
  );
};
