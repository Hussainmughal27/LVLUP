import React from 'react';
import { X } from 'lucide-react';
import { StreakCard } from './StreakCard';
import { StreakInfo } from '../utils/streak';

interface StreakSheetProps {
  open: boolean;
  streak: StreakInfo;
  onSick: () => void;
  onUndoSick: () => void;
  onClose: () => void;
}

/** Opens from the small streak pill on Home: the full streak card with the sick-day button. */
export const StreakSheet: React.FC<StreakSheetProps> = ({ open, streak, onSick, onUndoSick, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet w-full max-w-[480px] rounded-t-3xl border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Your streak</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <StreakCard
          streak={streak}
          onSick={() => {
            onClose();
            onSick();
          }}
          onUndoSick={() => {
            onUndoSick();
            onClose();
          }}
        />
      </div>
    </div>
  );
};
