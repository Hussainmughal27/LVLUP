import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { Card, SectionTitle } from './ui/Card';
import { Button } from './ui/Button';
import { UserSettings } from '../types/fitness';
import { PLAN, WEEKDAY_ORDER } from '../utils/planHelpers';
import { buildReminderIcs, downloadReminderIcs, isValidTime } from '../utils/reminder';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface ReminderCardProps {
  settings: UserSettings;
  onUpdate: (patch: Partial<Pick<UserSettings, 'reminderTime'>>) => void;
}

/**
 * A web app cannot ring by itself once it is closed, so the reminder is a repeating
 * calendar event with alarms. The phone's calendar app does the ringing.
 */
export const ReminderCard: React.FC<ReminderCardProps> = ({ settings, onUpdate }) => {
  const [sent, setSent] = useState(false);
  const time = settings.reminderTime ?? '18:00';
  const weekdays = WEEKDAY_ORDER.map((k, i) => (PLAN.week_template[k] !== 'rest' ? i : -1)).filter((i) => i >= 0);

  const create = () => {
    if (!isValidTime(time) || weekdays.length === 0) return;
    onUpdate({ reminderTime: time });
    downloadReminderIcs(buildReminderIcs(weekdays, time));
    setSent(true);
  };

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2">
        <Bell className="h-5 w-5 text-accent" />
        <SectionTitle>Workout reminder</SectionTitle>
      </div>
      <p className="text-sm leading-snug text-muted">
        Pick a time. We make a repeating calendar event for your training days ({weekdays.map((i) => DAY_NAMES[i]).join(', ')}), with
        an alarm 10 minutes before and at the start.
      </p>
      <label className="block">
        <span className="text-sm font-bold">Time</span>
        <input
          type="time"
          value={time}
          onChange={(e) => {
            setSent(false);
            if (isValidTime(e.target.value)) onUpdate({ reminderTime: e.target.value });
          }}
          className="mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base text-ink focus:border-accent focus:outline-none"
        />
      </label>
      <Button variant="secondary" full onClick={create} disabled={weekdays.length === 0}>
        Add to my calendar
      </Button>
      {sent && (
        <p className="text-xs font-semibold text-accent">
          Open the downloaded file to add it. If you change your training days or the time, add it again and delete the old event.
        </p>
      )}
      <p className="text-[11px] leading-snug text-muted">
        Why a calendar file? A web app cannot ring on its own when it is closed. Your calendar can.
      </p>
    </Card>
  );
};
