import React from 'react';
import {
  Calendar,
  Dumbbell,
  Flame,
  RotateCcw,
  Star,
  Trophy,
  User,
  Weight,
} from 'lucide-react';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dumbbell: Dumbbell,
  trophy: Trophy,
  flame: Flame,
  calendar: Calendar,
  body: User,
  rotate: RotateCcw,
  weight: Weight,
  star: Star,
};

export const AchievementIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'h-5 w-5',
}) => {
  const Icon = ICONS[name] ?? Star;
  return <Icon className={className} />;
};
