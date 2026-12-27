// Pure habit logic: no React, no storage, no device APIs. Unit-tested in tests/.
import type { AppState, DayEntry, DayKey, Frequency, Growth, Habit, Settings, TargetPlan } from './types.ts';
import {
  addDays, daysBetween, fromKey, lastNDays, startOfWeek, weekday, WEEKDAY_SHORT,
} from './dates.ts';

type WeekStart = 0 | 1;

export const DEFAULT_SETTINGS: Settings = {
  weekStart: 1,
  nudgeTime: '21:00',
  theme: 'system',
  autoUpdate: true,
};

export function emptyState(): AppState {
  return { version: 1, habits: [], settings: { ...DEFAULT_SETTINGS } };
}

export function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------------------------------------------------------------- creating

export interface HabitInput {
  name: string;
  motivation?: string;
  emoji?: string;
  color?: string;
  category?: string;
  kind?: Habit['kind'];
  target?: number;
  unit?: string;
  /** Amount added per check-in for a count habit. */
  step?: number;
  /** Grow the daily target over time; null turns growth off. */
  growth?: Growth | null;
  frequency?: Frequency;
  reminders?: string[];
  nudge?: boolean;
}

export function cleanFrequency(f: Frequency | undefined): Frequency {
  if (!f) return { type: 'daily' };
  switch (f.type) {
    case 'weekdays': {
      const days = [...new Set(f.days)].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
      if (days.length === 0) throw new Error('Pick at least one day of the week');
      return days.length === 7 ? { type: 'daily' } : { type: 'weekdays', days };
    }
    case 'perWeek': {
      const times = Math.round(f.times);
      if (!(times >= 1 && times <= 7)) throw new Error('Times per week must be between 1 and 7');
      return times === 7 ? { type: 'daily' } : { type: 'perWeek', times };
    }
    case 'interval': {
      const every = Math.round(f.every);
      if (!(every >= 1 && every <= 365)) throw new Error('Repeat every 1 to 365 days');
      return every === 1 ? { type: 'daily' } : { type: 'interval', every };
    }
    default:
      return { type: 'daily' };
  }
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function cleanGrowth(g: Growth | null | undefined, target: number): Growth | undefined {
  if (!g) return undefined;
  const by = Math.round(Number(g.by) * 100) / 100;
  const every = Math.round(Number(g.every));
  if (!(by > 0) || !(every >= 1 && every <= 365)) return undefined;
  const per = g.per === 'day' || g.per === 'month' ? g.per : 'week';
  const max = g.max !== undefined && Number(g.max) > target ? Math.round(Number(g.max)) : undefined;
  return { by, every, per, ...(max !== undefined ? { max } : {}) };
}

function sameGrowth(a: Growth | undefined, b: Growth | undefined): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/**
 * Apply edits. With `todayKey`, a change to the target or its growth starts a
 * new plan today and keeps the old one for the days before, so history and
 * streaks are still judged by the goal each day had.
 */
export function applyInput(base: Habit, input: HabitInput, todayKey?: DayKey): Habit {
  const name = (input.name ?? '').trim();
  if (!name) throw new Error('Give your habit a name');
  const kind = input.kind ?? base.kind;
  const target = kind === 'count' ? Math.max(1, Math.round(input.target ?? base.target)) : 1;
  const unit = kind === 'count' ? (input.unit ?? base.unit).trim() : '';
  const wanted = input.step ?? (input.target !== undefined || input.unit !== undefined ? undefined : base.step);
  const step = kind === 'count' ? cleanStep(wanted, target, unit) : undefined;
  const growth = kind === 'count' ? cleanGrowth(input.growth === undefined ? base.growth : input.growth, target) : undefined;
  let pastTargets = base.pastTargets;
  let targetSince = base.targetSince;
  const changed = kind !== base.kind || target !== base.target || !sameGrowth(growth, base.growth);
  if (todayKey && changed) {
    const since = base.targetSince ?? base.createdAt;
    if (since < todayKey) {
      const old: TargetPlan = { target: base.kind === 'count' ? base.target : 1, since, until: todayKey };
      if (base.kind === 'count' && base.growth) old.growth = base.growth;
      pastTargets = [...(base.pastTargets ?? []), old];
    }
    targetSince = todayKey;
  }
  const reminders = [...new Set((input.reminders ?? base.reminders).filter((t) => TIME_RE.test(t)))].sort();
  return {
    ...base,
    name,
    motivation: input.motivation?.trim() || undefined,
    emoji: input.emoji ?? base.emoji,
    color: input.color ?? base.color,
    category: input.category ?? base.category,
    kind,
    target,
    unit,
    step,
    growth,
    targetSince,
    pastTargets,
    frequency: cleanFrequency(input.frequency ?? base.frequency),
    reminders,
    nudge: input.nudge ?? base.nudge,
  };
}

export function createHabit(input: HabitInput, todayKey: DayKey, order = 0): Habit {
  const blank: Habit = {
    id: makeId(),
    name: '',
    emoji: '✨',
    color: '#7C5CFF',
    category: 'Other',
    kind: 'check',
    target: 1,
    unit: '',
    frequency: { type: 'daily' },
    reminders: [],
    nudge: true,
    createdAt: todayKey,
    archived: false,
    order,
    log: {},
  };
  return applyInput(blank, input);
}

// ---------------------------------------------------------------- locking

/** Days lock at midnight: only today can be logged, changed or noted. */
export function isLocked(key: DayKey, todayKey: DayKey): boolean {
  return key !== todayKey;
}

// ---------------------------------------------------------------- check-in size

const TIME_UNITS = /^(s|secs?|seconds?|m|mins?|minutes?|h|hrs?|hours?)$/i;

/** Minutes, hours or seconds. */
export function isTimeUnit(unit: string): boolean {
  return TIME_UNITS.test(unit.trim());
}

/** Timed habits are one block by default; everything else counts up by one. */
export function defaultStep(target: number, unit: string): number {
  return isTimeUnit(unit) ? target : 1;
}

function cleanStep(step: number | undefined, target: number, unit: string): number {
  if (step === undefined || !Number.isFinite(step) || step <= 0) return defaultStep(target, unit);
  return Math.min(target, Math.round(step * 100) / 100);
}

/** How much one tap adds. */
export function stepOf(habit: Habit): number {
  if (habit.kind !== 'count') return 1;
  const s = habit.step;
  return s && s > 0 ? Math.min(s, habit.target) : defaultStep(habit.target, habit.unit);
}

/**
 * How much one tap adds on a given day. A habit done in one go (the check-in
 * equals the whole target) always completes that day's target, even after the
 * target has grown: 10 squats growing to 14 is one tap of 14, not 10 then 20.
 * Smaller blocks keep their size, and the last one only adds what's left.
 */
export function stepFor(habit: Habit, key: DayKey): number {
  const s = stepOf(habit);
  if (habit.kind !== 'count') return s;
  const oneGo = s >= habit.target && (habit.target > 1 || isTimeUnit(habit.unit));
  return oneGo ? goal(habit, key) : s;
}

/** What a tap on the habit adds today: one step, never past the day's target. */
export function tapAmount(habit: Habit, key: DayKey, value: number): number {
  const target = goal(habit, key);
  return Math.max(0, Math.min(stepFor(habit, key), Math.round((target - value) * 100) / 100));
}

/**
 * Ways to split a daily target into equal check-ins, biggest blocks first:
 * 10 → 10, 5, 2, 1 (1 × 10, 2 × 5, 5 × 2, 10 × 1). At most 20 check-ins.
 */
export function splitOptions(target: number, max = 6): number[] {
  if (!Number.isInteger(target) || target < 1) return [];
  const out: number[] = [];
  for (let parts = 1; parts <= Math.min(target, 20) && out.length < max; parts++) {
    if (target % parts === 0) out.push(target / parts);
  }
  return out;
}

/** "2 × 5 min", or "5 min each" when the blocks don't divide the target evenly. */
export function stepLabel(target: number, step: number, unit: string): string {
  const u = unit ? ` ${unit}` : '';
  const parts = target / step;
  if (Number.isInteger(parts)) return `${parts} × ${step}${u}`;
  return `${step}${u} each`;
}

// ---------------------------------------------------------------- one day

// ---------------------------------------------------------------- growing targets

function periodsBetween(from: DayKey, to: DayKey, g: Growth): number {
  const days = daysBetween(from, to);
  if (days <= 0) return 0;
  if (g.per === 'day') return Math.floor(days / g.every);
  if (g.per === 'week') return Math.floor(days / (7 * g.every));
  const a = fromKey(from);
  const b = fromKey(to);
  let months = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) months -= 1;
  return Math.floor(Math.max(0, months) / g.every);
}

/** The plan (target and growth) that applied on a day. */
export function planOn(habit: Habit, key: DayKey): { target: number; growth?: Growth; since: DayKey } {
  for (const p of habit.pastTargets ?? []) {
    if (key >= p.since && key < p.until) return p;
  }
  const since = habit.targetSince ?? habit.createdAt;
  if (key < since && habit.pastTargets?.length) {
    // Before the first recorded plan: use the oldest one.
    const first = [...habit.pastTargets].sort((x, y) => (x.since < y.since ? -1 : 1))[0];
    return first;
  }
  return { target: habit.target, growth: habit.growth, since };
}

/** The daily target on a given day, after any growth. */
export function targetOn(habit: Habit, key: DayKey): number {
  const p = planOn(habit, key);
  if (!p.growth) return p.target;
  const grown = p.target + p.growth.by * periodsBetween(p.since, key, p.growth);
  const capped = p.growth.max !== undefined ? Math.min(p.growth.max, grown) : grown;
  return Math.round(capped * 100) / 100;
}

/** When and to what the target grows next, or null when it doesn't. */
export function nextGrowth(habit: Habit, key: DayKey): { day: DayKey; target: number } | null {
  const p = planOn(habit, key);
  const g = p.growth;
  if (!g) return null;
  const now = targetOn(habit, key);
  if (g.max !== undefined && now >= g.max) return null;
  // Walk forward to the first day whose target is higher (at most ~1 year of days).
  for (let i = 1; i <= 400; i++) {
    const d = addDays(key, i);
    if (targetOn(habit, d) > now) return { day: d, target: targetOn(habit, d) };
  }
  return null;
}

export function growthLabel(g: Growth, unit: string): string {
  const u = unit ? ` ${unit}` : '';
  const period = g.every === 1 ? g.per : `${g.every} ${g.per}s`;
  return `+${g.by}${u} every ${period}${g.max !== undefined ? `, up to ${g.max}` : ''}`;
}

export function goal(habit: Habit, key: DayKey): number {
  return habit.kind === 'count' ? targetOn(habit, key) : 1;
}

export function entryDone(habit: Habit, e: DayEntry | undefined, key: DayKey): boolean {
  return !!e && !e.skipped && e.value >= goal(habit, key);
}

export function isDone(habit: Habit, key: DayKey): boolean {
  return entryDone(habit, habit.log[key], key);
}

export function isSkipped(habit: Habit, key: DayKey): boolean {
  return !!habit.log[key]?.skipped;
}

/** 0…1 for the day; a skipped day counts as 0. */
export function progress(habit: Habit, key: DayKey): number {
  const e = habit.log[key];
  if (!e || e.skipped) return 0;
  return Math.min(1, e.value / goal(habit, key));
}

/** Completions in the week that contains `key`. */
export function weekCount(habit: Habit, key: DayKey, weekStart: WeekStart): number {
  const start = startOfWeek(key, weekStart);
  let n = 0;
  for (let i = 0; i < 7; i++) if (isDone(habit, addDays(start, i))) n++;
  return n;
}

/** Is the habit on the schedule for this day? Never before it was created. */
export function isScheduled(habit: Habit, key: DayKey): boolean {
  if (key < habit.createdAt) return false;
  const f = habit.frequency;
  switch (f.type) {
    case 'daily':
    case 'perWeek':
      return true;
    case 'weekdays':
      return f.days.includes(weekday(key));
    case 'interval':
      return daysBetween(habit.createdAt, key) % f.every === 0;
  }
}

/**
 * Should the person still do this habit on this day? This drives the
 * Today list and the reminders: a weekly-quota habit stops asking once
 * the quota is met, and a skipped or finished day never asks again.
 */
export function needsAction(habit: Habit, key: DayKey, weekStart: WeekStart): boolean {
  if (habit.archived || !isScheduled(habit, key)) return false;
  if (isDone(habit, key) || isSkipped(habit, key)) return false;
  if (habit.frequency.type === 'perWeek') {
    return weekCount(habit, key, weekStart) < habit.frequency.times;
  }
  return true;
}

/** Shown on the Today screen: anything that needs action or was handled today. */
export function showsOnDay(habit: Habit, key: DayKey, weekStart: WeekStart): boolean {
  if (habit.archived || key < habit.createdAt) return false;
  if (habit.log[key]) return true;
  return needsAction(habit, key, weekStart);
}

// ---------------------------------------------------------------- editing

function withEntry(habit: Habit, key: DayKey, entry: DayEntry | undefined, todayKey: DayKey): Habit {
  if (key > todayKey) return habit; // the future can't be logged
  const log = { ...habit.log };
  if (entry && (entry.value > 0 || entry.skipped || entry.note)) log[key] = entry;
  else delete log[key];
  // Logging a day before the habit existed back-fills it: start the habit there.
  const createdAt = entry && key < habit.createdAt ? key : habit.createdAt;
  return { ...habit, log, createdAt };
}

/** Tap: done ↔ not done. For a count habit, tapping fills it to the target or clears it. */
export function toggle(habit: Habit, key: DayKey, todayKey: DayKey): Habit {
  const e = habit.log[key];
  const done = entryDone(habit, e, key);
  return withEntry(habit, key, { ...e, skipped: false, value: done ? 0 : goal(habit, key) }, todayKey);
}

export function setValue(habit: Habit, key: DayKey, value: number, todayKey: DayKey): Habit {
  const e = habit.log[key];
  return withEntry(habit, key, { ...e, skipped: false, value: Math.max(0, Math.round(value * 100) / 100) }, todayKey);
}

export function increment(habit: Habit, key: DayKey, by: number, todayKey: DayKey): Habit {
  const current = habit.log[key]?.skipped ? 0 : habit.log[key]?.value ?? 0;
  return setValue(habit, key, current + by, todayKey);
}

export function setSkipped(habit: Habit, key: DayKey, skipped: boolean, todayKey: DayKey): Habit {
  const e = habit.log[key];
  return withEntry(habit, key, { ...e, value: skipped ? 0 : e?.value ?? 0, skipped }, todayKey);
}

export function setNote(habit: Habit, key: DayKey, note: string, todayKey: DayKey): Habit {
  const e = habit.log[key] ?? { value: 0 };
  return withEntry(habit, key, { ...e, note: note.trim() || undefined }, todayKey);
}

// ---------------------------------------------------------------- statistics

export interface Streak {
  count: number;
  unit: 'day' | 'week';
}

export function streakLabel(s: Streak): string {
  return `${s.count} ${s.unit}${s.count === 1 ? '' : 's'}`;
}

/** Weeks for a weekly-quota habit, oldest first, up to the week of `todayKey`. */
function weeksSinceCreated(habit: Habit, todayKey: DayKey, weekStart: WeekStart): DayKey[] {
  const first = startOfWeek(habit.createdAt, weekStart);
  const last = startOfWeek(todayKey, weekStart);
  const out: DayKey[] = [];
  for (let w = first; w <= last; w = addDays(w, 7)) out.push(w);
  return out;
}

/**
 * Current streak. Days the habit isn't scheduled on and skipped (rest)
 * days are passed over; today doesn't break the streak while it's open.
 * Weekly-quota habits count weeks in a row with the quota met.
 */
export function currentStreak(habit: Habit, todayKey: DayKey, weekStart: WeekStart): Streak {
  if (habit.frequency.type === 'perWeek') {
    const times = habit.frequency.times;
    const weeks = weeksSinceCreated(habit, todayKey, weekStart).reverse();
    let count = 0;
    for (let i = 0; i < weeks.length; i++) {
      const met = weekCount(habit, weeks[i], weekStart) >= times;
      if (met) count++;
      else if (i > 0) break; // the current week is still open
    }
    return { count, unit: 'week' };
  }
  let count = 0;
  let key = todayKey;
  if (!isDone(habit, key)) key = addDays(key, -1);
  for (; key >= habit.createdAt; key = addDays(key, -1)) {
    if (!isScheduled(habit, key) || isSkipped(habit, key)) continue;
    if (!isDone(habit, key)) break;
    count++;
  }
  return { count, unit: 'day' };
}

export function bestStreak(habit: Habit, todayKey: DayKey, weekStart: WeekStart): Streak {
  let best = 0;
  let run = 0;
  if (habit.frequency.type === 'perWeek') {
    const times = habit.frequency.times;
    for (const w of weeksSinceCreated(habit, todayKey, weekStart)) {
      if (weekCount(habit, w, weekStart) >= times) best = Math.max(best, ++run);
      else if (w !== startOfWeek(todayKey, weekStart)) run = 0;
    }
    return { count: best, unit: 'week' };
  }
  for (let key = habit.createdAt; key <= todayKey; key = addDays(key, 1)) {
    if (!isScheduled(habit, key) || isSkipped(habit, key)) continue;
    if (isDone(habit, key)) best = Math.max(best, ++run);
    else if (key !== todayKey) run = 0;
  }
  return { count: best, unit: 'day' };
}

/**
 * Habit strength, 0…100. An exponentially weighted average of recent
 * results, so it rises with consistency, survives a single slip, and decays
 * gently instead of resetting to zero like a streak. Partial progress on a
 * count habit earns partial credit.
 */
export function strength(habit: Habit, todayKey: DayKey, weekStart: WeekStart): number {
  let score = 0;
  const step = (value: number, halfLife: number) => {
    const alpha = 1 - Math.pow(0.5, 1 / halfLife);
    score = score * (1 - alpha) + alpha * value;
  };
  const f = habit.frequency;
  if (f.type === 'perWeek') {
    const current = startOfWeek(todayKey, weekStart);
    for (const w of weeksSinceCreated(habit, todayKey, weekStart)) {
      const v = Math.min(1, weekCount(habit, w, weekStart) / f.times);
      if (w === current && v < 1) break; // don't punish an unfinished week
      step(v, 3);
    }
    return Math.round(score * 100);
  }
  const perWeek = f.type === 'weekdays' ? f.days.length : f.type === 'interval' ? 7 / f.every : 7;
  const halfLife = Math.max(3, 14 * (perWeek / 7));
  for (let key = habit.createdAt; key <= todayKey; key = addDays(key, 1)) {
    if (!isScheduled(habit, key) || isSkipped(habit, key)) continue;
    const v = progress(habit, key);
    if (key === todayKey && v < 1) break;
    step(v, halfLife);
  }
  return Math.round(score * 100);
}

/**
 * Share of scheduled days done in the last `windowDays` days (0…1), or null
 * when nothing has been due yet. Days before the habit existed, rest days
 * and an unfinished today are left out, so a new habit isn't punished.
 */
export function completionRate(habit: Habit, todayKey: DayKey, weekStart: WeekStart, windowDays = 30): number | null {
  const f = habit.frequency;
  if (f.type === 'perWeek') {
    const fromWeek = startOfWeek(addDays(todayKey, -(windowDays - 1)), weekStart);
    const current = startOfWeek(todayKey, weekStart);
    let sum = 0;
    let weeks = 0;
    for (const w of weeksSinceCreated(habit, todayKey, weekStart)) {
      if (w < fromWeek) continue;
      const v = Math.min(1, weekCount(habit, w, weekStart) / f.times);
      if (w === current && v < 1) continue;
      sum += v;
      weeks++;
    }
    return weeks === 0 ? null : sum / weeks;
  }
  let due = 0;
  let hit = 0;
  for (const key of lastNDays(todayKey, windowDays)) {
    if (!isScheduled(habit, key) || isSkipped(habit, key)) continue;
    const done = isDone(habit, key);
    if (key === todayKey && !done) continue;
    due++;
    if (done) hit++;
  }
  return due === 0 ? null : hit / due;
}

export function totalCompletions(habit: Habit): number {
  return Object.entries(habit.log).filter(([k, e]) => entryDone(habit, e, k)).length;
}

/** Completions in each of the last `months` calendar months, oldest first. */
export function completionsByMonth(habit: Habit, todayKey: DayKey, months = 6): { month: string; count: number }[] {
  const [y, m] = todayKey.split('-').map(Number);
  const out: { month: string; count: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const count = Object.entries(habit.log).filter(([k, e]) => k.startsWith(prefix) && entryDone(habit, e, k)).length;
    out.push({ month: prefix, count });
  }
  return out;
}

/** Today's ring: how many of the habits on today's list are done. */
export function daySummary(habits: Habit[], key: DayKey, weekStart: WeekStart): { total: number; done: number } {
  const list = habits.filter((h) => showsOnDay(h, key, weekStart) && !isSkipped(h, key));
  return { total: list.length, done: list.filter((h) => isDone(h, key)).length };
}

/** Longest run of days on which every habit on the list was done ("perfect days"). */
export function perfectDayStreak(habits: Habit[], todayKey: DayKey, weekStart: WeekStart): number {
  let count = 0;
  let key = todayKey;
  const s0 = daySummary(habits, key, weekStart);
  if (s0.total === 0 || s0.done < s0.total) key = addDays(key, -1);
  for (let i = 0; i < 3650; i++, key = addDays(key, -1)) {
    const s = daySummary(habits, key, weekStart);
    if (s.total === 0) {
      if (habits.every((h) => key < h.createdAt)) break;
      continue;
    }
    if (s.done < s.total) break;
    count++;
  }
  return count;
}

export function frequencyLabel(f: Frequency): string {
  switch (f.type) {
    case 'daily':
      return 'Every day';
    case 'weekdays': {
      const d = f.days;
      if (d.length === 5 && [1, 2, 3, 4, 5].every((x) => d.includes(x))) return 'Weekdays';
      if (d.length === 2 && d.includes(0) && d.includes(6)) return 'Weekends';
      return d.map((x) => WEEKDAY_SHORT[x]).join(', ');
    }
    case 'perWeek':
      return `${f.times}× a week`;
    case 'interval':
      return `Every ${f.every} days`;
  }
}

// ---------------------------------------------------------------- backup

const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Check a backup file and return a clean state, or throw a readable error. */
export function parseBackup(raw: unknown, todayKey: DayKey): AppState {
  const data = raw as Partial<AppState> | undefined;
  if (!data || !Array.isArray(data.habits)) throw new Error('This file is not a Sheelam backup');
  const habits = data.habits.map((h: Partial<Habit>, i: number): Habit => {
    if (!h || typeof h.name !== 'string' || !h.name.trim()) throw new Error(`Habit ${i + 1} has no name`);
    const log: Record<DayKey, DayEntry> = {};
    for (const [k, e] of Object.entries(h.log ?? {})) {
      if (!KEY_RE.test(k) || !e || typeof e.value !== 'number') continue;
      log[k] = { value: e.value, ...(e.skipped ? { skipped: true } : {}), ...(e.note ? { note: String(e.note) } : {}) };
    }
    const first = Object.keys(log).sort()[0];
    const createdAt = typeof h.createdAt === 'string' && KEY_RE.test(h.createdAt) ? h.createdAt : first ?? todayKey;
    let frequency: Frequency;
    try {
      frequency = cleanFrequency(h.frequency);
    } catch {
      frequency = { type: 'daily' };
    }
    const base = createHabit({ name: h.name }, createdAt, i);
    return {
      ...applyInput(base, {
        name: h.name,
        motivation: h.motivation,
        emoji: typeof h.emoji === 'string' ? h.emoji : undefined,
        color: typeof h.color === 'string' ? h.color : undefined,
        category: typeof h.category === 'string' ? h.category : undefined,
        kind: h.kind === 'count' ? 'count' : 'check',
        target: typeof h.target === 'number' ? h.target : 1,
        unit: typeof h.unit === 'string' ? h.unit : '',
        step: typeof h.step === 'number' ? h.step : undefined,
        growth: h.growth && typeof h.growth === 'object' ? h.growth : undefined,
        frequency,
        reminders: Array.isArray(h.reminders) ? h.reminders : [],
        nudge: h.nudge !== false,
      }),
      id: typeof h.id === 'string' && h.id ? h.id : base.id,
      createdAt: first && first < createdAt ? first : createdAt,
      archived: !!h.archived,
      targetSince: typeof h.targetSince === 'string' ? h.targetSince : undefined,
      pastTargets: Array.isArray(h.pastTargets) ? h.pastTargets.filter((p) => p && typeof p.target === 'number' && typeof p.since === 'string' && typeof p.until === 'string') : undefined,
      order: typeof h.order === 'number' ? h.order : i,
      log,
    };
  });
  return { version: 1, habits, settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) } };
}

/**
 * A tap on the home screen widget: adds one check-in step until the habit is
 * done, and a tap on a done habit clears today so a mistaken tap can be undone.
 */
export function widgetTap(habit: Habit, key: DayKey): Habit {
  if (isDone(habit, key) || isSkipped(habit, key)) return setValue(habit, key, 0, key);
  const next = increment(habit, key, stepFor(habit, key), key);
  const target = goal(habit, key);
  const v = next.log[key]?.value ?? 0;
  return v > target ? setValue(habit, key, target, key) : next;
}

/** Today's check-in slots: one per check-in step (8 at 3 a go = 3 slots: 3, 6, 8). */
export function slotsOf(habit: Habit, key: DayKey): { count: number; step: number; fills: number[] } {
  const target = goal(habit, key);
  const step = stepFor(habit, key);
  const count = Math.max(1, Math.ceil(target / step - 1e-9));
  const e = habit.log[key];
  const value = e?.skipped ? 0 : e?.value ?? 0;
  const fills = Array.from({ length: count }, (_, i) => {
    const from = i * step;
    const to = Math.min(target, (i + 1) * step);
    return Math.max(0, Math.min(1, (value - from) / (to - from)));
  });
  return { count, step, fills };
}

/**
 * A tap on check-in slot `i` in the widget: an empty slot fills everything up
 * to it; tapping a filled slot empties it and the ones after it.
 */
export function tapSlot(habit: Habit, key: DayKey, i: number): Habit {
  const target = goal(habit, key);
  const { count, step, fills } = slotsOf(habit, key);
  const slot = Math.max(0, Math.min(count - 1, i));
  const value = fills[slot] >= 1 ? slot * step : Math.min(target, (slot + 1) * step);
  return setValue(habit, key, value, key);
}

// ---------------------------------------------------------------- categories

/** A category name as typed: trimmed, inner spaces collapsed, at most 24 characters. */
export function cleanCategory(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, 24);
}

/**
 * Every category to offer: the built-in ones, then the person's own (including
 * any a habit uses that is not in either list, e.g. from a restored backup).
 */
export function allCategories(state: AppState, builtIn: string[]): { name: string; custom: boolean }[] {
  const seen = new Set<string>();
  const out: { name: string; custom: boolean }[] = [];
  const add = (name: string, custom: boolean) => {
    const key = name.toLowerCase();
    if (!name || seen.has(key)) return;
    seen.add(key);
    out.push({ name, custom });
  };
  builtIn.forEach((c) => add(c, false));
  (state.settings.customCategories ?? []).forEach((c) => add(c, true));
  state.habits.forEach((h) => add(h.category, true));
  return out;
}

/** Add a category; returns the state unchanged if it already exists (any case). */
export function addCategory(state: AppState, raw: string, builtIn: string[]): AppState {
  const name = cleanCategory(raw);
  if (!name || allCategories(state, builtIn).some((c) => c.name.toLowerCase() === name.toLowerCase())) return state;
  return { ...state, settings: { ...state.settings, customCategories: [...(state.settings.customCategories ?? []), name] } };
}

/** Rename one of the person's categories, and every habit in it. */
export function renameCategory(state: AppState, from: string, raw: string, builtIn: string[]): AppState {
  const to = cleanCategory(raw);
  if (!to || builtIn.includes(from)) return state;
  const clash = allCategories(state, builtIn).find((c) => c.name.toLowerCase() === to.toLowerCase() && c.name !== from);
  const target = clash ? clash.name : to; // renaming onto an existing one merges them
  const cur = state.settings.customCategories ?? [];
  const mapped = cur.includes(from) ? cur.map((c) => (c === from ? target : c)) : [...cur, target];
  const seen = new Set<string>();
  const customCategories = mapped.filter((c) => {
    const k = c.toLowerCase();
    if (seen.has(k) || builtIn.includes(c)) return false;
    seen.add(k);
    return true;
  });
  return {
    ...state,
    settings: { ...state.settings, customCategories },
    habits: state.habits.map((h) => (h.category === from ? { ...h, category: target } : h)),
  };
}

/** Delete one of the person's categories. Its habits are kept and move to "Other". */
export function deleteCategory(state: AppState, name: string, builtIn: string[]): AppState {
  if (builtIn.includes(name)) return state;
  return {
    ...state,
    settings: { ...state.settings, customCategories: (state.settings.customCategories ?? []).filter((c) => c !== name) },
    habits: state.habits.map((h) => (h.category === name ? { ...h, category: 'Other' } : h)),
  };
}
