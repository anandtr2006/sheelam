// App-wide state: one small store, persisted to the phone after every change.
import { useSyncExternalStore } from 'react';
import type { AppState, DayKey, Habit, Settings } from './types';
import * as H from './habits';
import { emptyState } from './habits';
import { loadState, saveState } from './storage';
import { today } from './dates';
import { syncReminders } from './reminders';
import { Platform } from 'react-native';
import { demoState } from './demo';
import { CATEGORIES } from './templates';

let state: AppState = emptyState();
let loaded = false;
const listeners = new Set<() => void>();
let reminderTimer: ReturnType<typeof setTimeout> | undefined;

function emit() {
  listeners.forEach((l) => l());
}

function set(next: AppState, opts: { reminders?: boolean } = {}) {
  state = next;
  emit();
  saveState(state).catch((e) => console.warn('Saving failed', e));
  if (opts.reminders !== false) {
    // Coalesce bursts of taps into one reschedule.
    clearTimeout(reminderTimer);
    reminderTimer = setTimeout(() => {
      syncReminders(state).catch((e) => console.warn('Reminder sync failed', e));
    }, 600);
  }
  scheduleWidgetRefresh();
}

let widgetTimer: ReturnType<typeof setTimeout> | undefined;
/** Redraw the home screen widget shortly after a change (Android only). */
export function scheduleWidgetRefresh() {
  if (Platform.OS !== 'android') return;
  clearTimeout(widgetTimer);
  widgetTimer = setTimeout(() => {
    // Loaded lazily so the widget code stays out of the startup path.
    import('../widget/render')
      .then((m) => m.refreshWidgets(state))
      .catch((e) => console.warn('Widget refresh failed', e));
  }, 400);
}

/** Load from disk. Also called when the app returns to the foreground, to pick
 *  up check-ins made from a notification while the app was closed. */
export async function hydrate(): Promise<void> {
  const search = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.search : '';
  if (search.includes('demo')) {
    if (!loaded) state = demoState(search.includes('light') ? 'light' : 'dark');
    loaded = true;
    emit();
    return;
  }
  state = await loadState();
  loaded = true;
  emit();
  syncReminders(state).catch((e) => console.warn('Reminder sync failed', e));
  scheduleWidgetRefresh();
}

export function getState(): AppState {
  return state;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState);
}

export function useLoaded(): boolean {
  return useSyncExternalStore(subscribe, () => loaded);
}

export function useHabit(id: string | undefined): Habit | undefined {
  const s = useAppState();
  return s.habits.find((h) => h.id === id);
}

// ---------------------------------------------------------------- actions

function updateHabit(id: string, fn: (h: Habit) => Habit) {
  set({ ...state, habits: state.habits.map((h) => (h.id === id ? fn(h) : h)) });
}

export const actions = {
  addHabit(input: H.HabitInput): Habit {
    const order = state.habits.reduce((m, h) => Math.max(m, h.order + 1), 0);
    const habit = H.createHabit(input, today(), order);
    set({ ...state, habits: [...state.habits, habit] });
    return habit;
  },
  editHabit(id: string, input: H.HabitInput) {
    updateHabit(id, (h) => H.applyInput(h, input, today()));
  },
  deleteHabit(id: string) {
    set({ ...state, habits: state.habits.filter((h) => h.id !== id) });
  },
  setArchived(id: string, archived: boolean) {
    updateHabit(id, (h) => ({ ...h, archived }));
  },
  move(id: string, dir: -1 | 1) {
    const list = [...state.habits].sort((a, b) => a.order - b.order);
    const i = list.findIndex((h) => h.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const order = new Map(list.map((h, n) => [h.id, n]));
    set({ ...state, habits: state.habits.map((h) => ({ ...h, order: order.get(h.id) ?? h.order })) }, { reminders: false });
  },
  toggle(id: string, key: DayKey) {
    if (H.isLocked(key, today())) return;
    updateHabit(id, (h) => H.toggle(h, key, today()));
  },
  increment(id: string, key: DayKey, by: number) {
    if (H.isLocked(key, today())) return;
    updateHabit(id, (h) => H.increment(h, key, by, today()));
  },
  setValue(id: string, key: DayKey, value: number) {
    if (H.isLocked(key, today())) return;
    updateHabit(id, (h) => H.setValue(h, key, value, today()));
  },
  setSkipped(id: string, key: DayKey, skipped: boolean) {
    if (H.isLocked(key, today())) return;
    updateHabit(id, (h) => H.setSkipped(h, key, skipped, today()));
  },
  setNote(id: string, key: DayKey, note: string) {
    if (H.isLocked(key, today())) return;
    set({ ...state, habits: state.habits.map((h) => (h.id === id ? H.setNote(h, key, note, today()) : h)) }, { reminders: false });
  },
  addCategory(name: string) {
    set(H.addCategory(state, name, CATEGORIES), { reminders: false });
  },
  renameCategory(from: string, to: string) {
    set(H.renameCategory(state, from, to, CATEGORIES), { reminders: false });
  },
  deleteCategory(name: string) {
    set(H.deleteCategory(state, name, CATEGORIES), { reminders: false });
  },
  updateSettings(patch: Partial<Settings>) {
    const reminders = 'nudgeTime' in patch || 'weekStart' in patch || 'lockProgress' in patch;
    set({ ...state, settings: { ...state.settings, ...patch } }, { reminders });
  },
  replaceAll(next: AppState) {
    set(next);
  },
};
