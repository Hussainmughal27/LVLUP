import React, { useEffect, useState } from 'react';
import { Film, Pause, Play } from 'lucide-react';
import { t } from '../i18n';

interface ExerciseAnimationProps {
  frames: string[];
  alt: string;
  /** 'full' = 4:3 card with tap-to-pause, 'thumb' = small square, always playing */
  variant?: 'full' | 'thumb';
}

const FRAME_MS = 900;

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const Placeholder: React.FC<{ variant: 'full' | 'thumb' }> = ({ variant }) =>
  variant === 'thumb' ? (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-[#0B0B0F]">
      <Film className="h-5 w-5 text-[#8E8E9E]" />
    </div>
  ) : (
    <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#272733] bg-[#0B0B0F] px-4 text-center">
      <Film className="h-7 w-7 text-[#8E8E9E]" />
      <p className="text-xs font-medium text-[#8E8E9E]">{t('exercises.noMedia')}</p>
    </div>
  );

export const ExerciseAnimation: React.FC<ExerciseAnimationProps> = ({
  frames,
  alt,
  variant = 'full',
}) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(
    () => variant === 'thumb' || !prefersReducedMotion()
  );
  const [failed, setFailed] = useState(false);

  const count = frames.length;
  const animated = count > 1 && playing && !failed;

  useEffect(() => {
    if (!animated) return;
    const id = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % count);
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [animated, count]);

  if (count === 0 || failed) return <Placeholder variant={variant} />;

  // All frames stay mounted (stacked) so they are preloaded and never flicker.
  const images = (
    <>
      {frames.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={i === 0 ? alt : ''}
          aria-hidden={i === 0 ? undefined : true}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ease-in-out ${
            i === frameIdx ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </>
  );

  if (variant === 'thumb') {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#0B0B0F]">
        {images}
      </div>
    );
  }

  const boxClass =
    'relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#272733] bg-[#0B0B0F]';

  if (count === 1) {
    return <div className={boxClass}>{images}</div>;
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? t('exercises.tapToPause') : t('exercises.tapToPlay')}
      className={`${boxClass} focus-visible:outline-2 focus-visible:outline-[#C6FF3D]`}
    >
      {images}
      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[11px] font-semibold text-[#F2F2F5]">
        {playing ? (
          <Pause className="h-3 w-3" />
        ) : (
          <Play className="h-3 w-3 fill-current" />
        )}
        {playing ? t('exercises.tapToPause') : t('exercises.tapToPlay')}
      </span>
    </button>
  );
};
