import React from 'react';
import {
  CalendarDays,
  Dumbbell,
  House,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import { t } from '../i18n';
import { navigate, RoutePath } from '../router';

const TABS: {
  path: RoutePath;
  labelKey: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { path: '/', labelKey: 'nav.home', Icon: House },
  { path: '/plan', labelKey: 'nav.plan', Icon: CalendarDays },
  { path: '/exercises', labelKey: 'nav.exercises', Icon: Dumbbell },
  { path: '/progress', labelKey: 'nav.progress', Icon: TrendingUp },
  { path: '/profile', labelKey: 'nav.profile', Icon: UserRound },
];

export const TAB_PATHS = TABS.map((tab) => tab.path);

export const TabBar: React.FC<{ current: RoutePath }> = ({ current }) => (
  <nav
    aria-label="Primary"
    className="fixed bottom-0 left-1/2 z-30 w-full max-w-[390px] -translate-x-1/2 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
  >
    <div className="grid grid-cols-5 px-1 pt-1.5 pb-1">
      {TABS.map(({ path, labelKey, Icon }) => {
        const active = current === path;
        return (
          <button
            key={path}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => navigate(path)}
            className="flex min-h-[56px] flex-col items-center justify-center gap-0.5"
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                active ? 'bg-accent/15 text-accent' : 'text-muted'
              }`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <span
              className={`text-[10px] font-bold ${
                active ? 'text-accent' : 'text-muted'
              }`}
            >
              {t(labelKey)}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
