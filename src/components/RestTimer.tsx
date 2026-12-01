import React, { useEffect, useRef, useState } from 'react';
import { Timer, X } from 'lucide-react';
import { t } from '../i18n';
import { playRestDoneSound } from '../utils/sound';

interface RestTimerProps {
  endAt: number | null;
  onAdjustSeconds: (deltaSeconds: number) => void;
  onDismiss: () => void;
}

const GO_VISIBLE_MS = 3000;

export const RestTimer: React.FC<RestTimerProps> = ({
  endAt,
  onAdjustSeconds,
  onDismiss,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  });

  // Depends ONLY on endAt, so re-renders never restart the timer or the beep.
  useEffect(() => {
    if (!endAt) {
      setRemainingMs(0);
      return;
    }

    let finished = false;

    const tick = () => {
      const diff = endAt - Date.now();

      if (diff > 0) {
        setRemainingMs(diff);
        return;
      }

      setRemainingMs(0);

      // Finished long ago (e.g. phone was locked): close silently.
      if (diff <= -GO_VISIBLE_MS) {
        onDismissRef.current();
        return;
      }

      if (!finished) {
        finished = true;
        navigator.vibrate?.([200, 100, 200]);
        void playRestDoneSound();
      }
    };

    tick();
    const interval = window.setInterval(tick, 250);
    const onVisible = () => tick();
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [endAt]);

  if (!endAt) return null;

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const isFinished = totalSeconds <= 0;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="anim-sheet fixed bottom-0 left-1/2 z-40 w-full max-w-[390px] -translate-x-1/2 rounded-t-3xl border-t border-[#272733] bg-[#16161D] px-5 pt-4 pb-6 shadow-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8E8E9E]">
          <Timer className="h-4 w-4 text-[#C6FF3D]" />
          <span>{t('timer.title')}</span>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={t('timer.skip')}
          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#272733] bg-[#0B0B0F] text-[#8E8E9E] active:bg-[#1E1E28]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="my-3 text-center">
        {isFinished ? (
          <p className="font-mono text-5xl font-black tracking-tight text-[#C6FF3D]">
            {t('timer.go')}
          </p>
        ) : (
          <p className="font-mono text-5xl font-black tracking-tight text-[#F2F2F5]">
            {formatted}
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onAdjustSeconds(-15)}
          className="min-h-[48px] rounded-2xl border border-[#272733] bg-[#0B0B0F] text-sm font-bold text-[#F2F2F5] active:bg-[#1E1E28]"
        >
          {t('timer.minus15')}
        </button>
        <button
          type="button"
          onClick={() => onAdjustSeconds(15)}
          className="min-h-[48px] rounded-2xl border border-[#272733] bg-[#0B0B0F] text-sm font-bold text-[#F2F2F5] active:bg-[#1E1E28]"
        >
          {t('timer.plus15')}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[48px] rounded-2xl bg-[#C6FF3D] text-sm font-black text-[#0B0B0F] active:opacity-90"
        >
          {t('timer.skip')}
        </button>
      </div>
    </div>
  );
};