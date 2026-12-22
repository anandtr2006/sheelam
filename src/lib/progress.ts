// Today's completion, as a percentage, for the lock screen widget and notification. Pure.
import type { AppState, DayKey } from './types.ts';
import { daySummary } from './habits.ts';

export interface DayProgress { done: number; total: number; pct: number }

export function dayProgress(state: AppState, key: DayKey): DayProgress {
  const { done, total } = daySummary(state.habits, key, state.settings.weekStart);
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

/** Title and body of the lock screen progress notification. */
export function progressText(p: DayProgress): { title: string; body: string } {
  if (p.total === 0) return { title: 'Today · nothing due', body: 'A free day.' };
  if (p.done >= p.total) return { title: `Today · 100% done`, body: `All ${p.total} habits done. Well kept.` };
  const left = p.total - p.done;
  return { title: `Today · ${p.pct}% done`, body: `${p.done} of ${p.total} habits done, ${left} to go.` };
}
