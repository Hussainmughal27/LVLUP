import React, { useEffect, useRef, useState } from 'react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { SpokenText } from '../SpokenText';
import { Button } from '../ui/Button';
import { PlayerFooter } from './PlayerFooter';
import { t } from '../../i18n';
import { playRestDoneSound } from '../../utils/sound';

interface RestViewProps {
  endAt: number;
  totalMs: number;
  exerciseName: string;
  nextTitle: string;
  nextDetail: string;
  frames: string[];
  message?: string | null;
  onAdjust: (deltaSeconds: number) => void;
  onContinue: () => void;
}

const GO_VISIBLE_MS = 3000;
const RADIUS = 100;
const CIRC = 2 * Math.PI * RADIUS;

export const RestView: React.FC<RestViewProps> = ({
  endAt,
  totalMs,
  exerciseName,
  nextTitle,
  nextDetail,
  frames,
  message,
  onAdjust,
  onContinue,
}) => {
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, endAt - Date.now()));
  const continueRef = useRef(onContinue);
  useEffect(() => {
    continueRef.current = onContinue;
  });

  // Depends only on endAt: re-renders never restart the beep or the countdown.
  useEffect(() => {
    let finished = false;
    let moved = false;

    const tick = () => {
      const diff = endAt - Date.now();
      if (diff > 0) {
        setRemainingMs(diff);
        return;
      }
      setRemainingMs(0);

      if (diff <= -GO_VISIBLE_MS) {
        if (!moved) {
          moved = true;
          continueRef.current();
        }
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

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const finishedNow = remainingMs <= 0;
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  const fraction = totalMs > 0 ? Math.min(1, remainingMs / totalMs) : 0;

  return (
    <>
      <div className="anim-page flex flex-col items-center px-4 pt-6 pb-40">
        <p className="text-xs font-bold tracking-wider text-muted uppercase">
          {t('player.restTitle')} · {exerciseName}
        </p>

        <div className="relative mt-6 h-[240px] w-[240px]">
          <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90">
            <circle
              cx="120"
              cy="120"
              r={RADIUS}
              className="fill-none stroke-elevated"
              strokeWidth="12"
            />
            <circle
              cx="120"
              cy="120"
              r={RADIUS}
              className="fill-none stroke-accent"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC * (1 - fraction)}
              style={{ transition: 'stroke-dashoffset 250ms linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {finishedNow ? (
              <span className="anim-pop font-mono text-5xl font-black text-accent">
                {t('timer.go')}
              </span>
            ) : (
              <span className="font-mono text-5xl font-black">
                {mm}:{ss}
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => onAdjust(-15)}>
            {t('timer.minus15')}
          </Button>
          <Button variant="secondary" onClick={() => onAdjust(15)}>
            {t('timer.plus15')}
          </Button>
        </div>

        {message && (
          <SpokenText
            text={message}
            className="mt-5 w-full rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-left text-sm leading-relaxed font-bold text-accent"
          />
        )}

        <div className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3">
          {frames.length > 0 && (
            <div className="h-14 w-14 shrink-0">
              <ExerciseAnimation variant="thumb" frames={frames} alt={exerciseName} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wider text-muted uppercase">
              {t('player.nextUp')}
            </p>
            <p className="truncate text-sm font-extrabold">{nextTitle}</p>
            <p className="font-mono text-xs text-muted">{nextDetail}</p>
          </div>
        </div>
      </div>

      <PlayerFooter>
        <Button size="lg" full onClick={onContinue}>
          {t('player.startNextSet')}
        </Button>
      </PlayerFooter>
    </>
  );
};
