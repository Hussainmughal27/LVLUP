import React from 'react';
import { Lock } from 'lucide-react';
import { AchievementState } from '../types/fitness';
import { ACHIEVEMENTS } from '../utils/achievements';
import { AchievementIcon } from './AchievementIcon';

interface AchievementGridProps {
  unlocked: AchievementState[];
}

export const AchievementGrid: React.FC<AchievementGridProps> = ({ unlocked }) => {
  const done = new Set(unlocked.map((a) => a.id));
  // Unlocked first, then the rest in their original order.
  const sorted = [...ACHIEVEMENTS].sort(
    (a, b) => Number(done.has(b.id)) - Number(done.has(a.id))
  );

  return (
    <div className="space-y-2.5">
      <p className="text-xs font-semibold text-muted">
        {done.size} of {ACHIEVEMENTS.length} unlocked
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        {sorted.map((a) => {
          const isOn = done.has(a.id);
          return (
            <div
              key={a.id}
              className={`rounded-2xl border p-3 ${
                isOn ? 'border-accent/50 bg-accent/10' : 'border-line bg-bg opacity-70'
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  isOn ? 'bg-accent text-accent-ink' : 'bg-elevated text-muted'
                }`}
              >
                {isOn ? <AchievementIcon name={a.icon} /> : <Lock className="h-4 w-4" />}
              </span>
              <p className="mt-2 text-sm leading-tight font-black">{a.title}</p>
              <p className="mt-1 text-[11px] leading-snug text-muted">{a.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
