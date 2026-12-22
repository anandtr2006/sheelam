// Works out which reminders to schedule. Pure, so it can be unit-tested; the
// device side lives in reminders.ts.
//
// Android can't skip a single day of a repeating alarm, so instead of
// repeating triggers we schedule one-off notifications for the next couple
// of weeks and rebuild the whole plan whenever something changes. A habit
// that's already done (or a weekly quota already met) simply gets no
// reminder, which is what makes the nudges feel smart instead of naggy.
import type { AppState, DayKey, Habit } from './types.ts';
import { addDays, atTime, toKey } from './dates.ts';
import { needsAction, targetOn } from './habits.ts';
import { iconText } from './icons.ts';

export interface PlannedNotification {
  id: string;
  type: 'reminder' | 'nudge' | 'comeback';
  habitId?: string;
  day: DayKey;
  date: Date;
  title: string;
  body: string;
}

const REMINDER_LINES = [
  'Small steps, every day.',
  "A couple of minutes now keeps the streak alive.",
  'Future you will be glad you did.',
  'Show up, even if it is a small version.',
  "You've got this.",
];

function pick<T>(list: T[], seed: string): T {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

function reminderText(h: Habit, day: DayKey): { title: string; body: string } {
  const amount = h.kind === 'count' ? ` · ${targetOn(h, day)} ${h.unit}`.trimEnd() : '';
  return {
    title: `${iconText(h.emoji)} ${h.name}${amount}`.trim(),
    body: h.motivation ? `Remember why: ${h.motivation}` : pick(REMINDER_LINES, h.id + day),
  };
}

export const MAX_SCHEDULED = 400; // Android allows about 500 alarms per app

export function planReminders(state: AppState, now: Date, horizonDays = 14): PlannedNotification[] {
  const { settings } = state;
  const habits = state.habits.filter((h) => !h.archived);
  const todayKey = toKey(now);
  const out: PlannedNotification[] = [];

  for (let i = 0; i < horizonDays; i++) {
    const day = addDays(todayKey, i);
    const pending = habits.filter((h) => needsAction(h, day, settings.weekStart));

    for (const h of pending) {
      for (const t of h.reminders) {
        const date = atTime(day, t);
        if (date <= now) continue;
        out.push({ id: `r:${h.id}:${day}:${t}`, type: 'reminder', habitId: h.id, day, date, ...reminderText(h, day) });
      }
    }

    // One evening nudge per day for everything still open, instead of one per habit.
    const nudged = pending.filter((h) => h.nudge);
    const nudgeAt = atTime(day, settings.nudgeTime);
    if (nudged.length > 0 && nudgeAt > now) {
      const names = nudged.map((h) => `${iconText(h.emoji)} ${h.name}`.trim());
      const single = nudged.length === 1;
      out.push({
        id: `n:${day}`,
        type: 'nudge',
        habitId: single ? nudged[0].id : undefined,
        day,
        date: nudgeAt,
        title: single ? `Still time for ${nudged[0].name}` : `${nudged.length} habits still open today`,
        body: single ? "Don't break the chain. It only takes a moment." : names.join(' · '),
      });
    }
  }

  out.sort((a, b) => a.date.getTime() - b.date.getTime());
  const capped = out.slice(0, MAX_SCHEDULED - 1);

  // If the app isn't opened for a while the plan runs out; say so gently.
  if (capped.length > 0) {
    const lastDay = addDays(todayKey, horizonDays - 1);
    const date = atTime(lastDay, '10:00');
    if (date > now) {
      capped.push({
        id: `c:${lastDay}`, type: 'comeback', day: lastDay, date,
        title: 'Your habits miss you',
        body: 'Open Sheelam to check in and keep your reminders coming.',
      });
    }
  }
  return capped;
}
