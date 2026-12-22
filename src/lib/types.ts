/** A calendar day in the phone's local time, written as "YYYY-MM-DD". */
export type DayKey = string;

export type Frequency =
  | { type: 'daily' }
  /** Only on these weekdays. Sunday = 0 … Saturday = 6. */
  | { type: 'weekdays'; days: number[] }
  /** Any days, as long as it happens `times` times in the week. */
  | { type: 'perWeek'; times: number }
  /** Every `every` days, counted from the day the habit was created. */
  | { type: 'interval'; every: number };

export type HabitKind =
  /** Done or not done. */
  | 'check'
  /** Measured: done when the day's value reaches `target` (glasses, pages, minutes…). */
  | 'count';

export interface Growth {
  /** Added to the daily target each period. */
  by: number;
  /** Length of a period, in `per` units. */
  every: number;
  per: 'day' | 'week' | 'month';
  /** Stop growing at this target. */
  max?: number;
}

/** A target that applied from `since` up to (not including) `until`. */
export interface TargetPlan {
  target: number;
  growth?: Growth;
  since: DayKey;
  until: DayKey;
}

export interface DayEntry {
  /** 1 for a done check habit; the amount for a count habit. */
  value: number;
  /** A deliberate rest day: it neither breaks nor extends a streak. */
  skipped?: boolean;
  note?: string;
}

export interface Habit {
  id: string;
  name: string;
  /** Why this matters to you, shown on the habit's page. */
  motivation?: string;
  emoji: string;
  color: string;
  category: string;
  kind: HabitKind;
  target: number;
  unit: string;
  /**
   * How much one tap adds for a count habit, so a 10 minute habit can be one
   * 10 minute block, 2 × 5 or 5 × 2. Older habits don't have it; see stepOf().
   */
  step?: number;
  /** Optional: the daily target grows over time (8 push-ups, +1 every week). */
  growth?: Growth;
  /** Day the current target and growth took effect. Missing means since createdAt. */
  targetSince?: DayKey;
  /** Earlier targets, so past days keep being judged by the goal they had then. */
  pastTargets?: TargetPlan[];
  frequency: Frequency;
  /** Reminder times as "HH:MM", 24-hour. */
  reminders: string[];
  /** Send one more nudge in the evening if the habit is still not done. */
  nudge: boolean;
  createdAt: DayKey;
  archived: boolean;
  order: number;
  log: Record<DayKey, DayEntry>;
}

export interface Settings {
  /** Used in the greeting on the Today screen. */
  name?: string;
  /** 0 = week starts on Sunday, 1 = Monday. */
  weekStart: 0 | 1;
  /** Time of the evening nudge for habits still not done, "HH:MM". */
  nudgeTime: string;
  theme: 'system' | 'light' | 'dark';
  autoUpdate: boolean;
  /** Categories the person made, in the order they were added. */
  customCategories?: string[];
  /** Keep a silent notification with today's percentage, so it shows on the lock screen. */
  lockProgress?: boolean;
  lastUpdateCheck?: number;
  /** Release tag the person chose to skip. */
  skippedVersion?: string;
}

export interface AppState {
  version: 1;
  habits: Habit[];
  settings: Settings;
}
