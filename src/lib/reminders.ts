// Device side of reminders: channels, the action buttons on a notification,
// scheduling, and what happens when "Done" or "Snooze" is tapped.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { AppState } from './types';
import { planReminders } from './reminderPlan';
import { loadState, saveState } from './storage';
import { goal, isDone, isLocked, setValue } from './habits';
import { addDays, today } from './dates';
import { iconText } from './icons';
import { dayProgress, progressText } from './progress';

export const CHANNEL_ID = 'habit-reminders';
export const CATEGORY_HABIT = 'habit';
export const ACTION_DONE = 'done';
export const ACTION_SNOOZE = 'snooze';
export const BACKGROUND_TASK = 'sheelam-notification-actions';
export const PROGRESS_CHANNEL = 'today-progress';
export const PROGRESS_ID = 'progress';

let setupDone = false;

export async function setupNotifications(): Promise<void> {
  if (setupDone) return;
  setupDone = true;
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // The progress notification updates quietly; never pop it up over the app.
      const quiet = (n.request.content.data as { type?: string } | undefined)?.type === 'progress';
      return { shouldShowBanner: !quiet, shouldShowList: true, shouldPlaySound: !quiet, shouldSetBadge: false };
    },
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Habit reminders',
      description: 'Reminders for habits that are still open today',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#7C5CFF',
    });
    await Notifications.setNotificationChannelAsync(PROGRESS_CHANNEL, {
      name: "Today's progress",
      description: 'A silent notification with the percentage of today’s habits done, shown on the lock screen',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: null,
      enableVibrate: false,
      showBadge: false,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY_HABIT, [
    { identifier: ACTION_DONE, buttonTitle: 'Mark done', options: { opensAppToForeground: false } },
    { identifier: ACTION_SNOOZE, buttonTitle: 'In 1 hour', options: { opensAppToForeground: false } },
  ]);
}

export async function hasPermission(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted;
}

export async function askPermission(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return true;
  if (!p.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync();
  return r.granted;
}

let syncing: Promise<void> = Promise.resolve();

/** Throw away every scheduled reminder and schedule a fresh plan. */
export function syncReminders(state: AppState): Promise<void> {
  // Serialise: two overlapping syncs would leave duplicates behind.
  syncing = syncing.catch(() => undefined).then(() => doSync(state));
  return syncing;
}

async function doSync(state: AppState): Promise<void> {
  await setupNotifications();
  if (!(await hasPermission())) return;
  // Keep snoozes ("s:…"); everything else is rebuilt from the plan.
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of scheduled) {
    if (!n.identifier.startsWith('s:')) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  const plan = planReminders(state, new Date());
  for (const n of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: n.id,
      content: {
        title: n.title,
        body: n.body,
        data: { type: n.type, habitId: n.habitId ?? null, day: n.day },
        categoryIdentifier: n.type === 'reminder' || (n.type === 'nudge' && n.habitId) ? CATEGORY_HABIT : undefined,
        color: '#7C5CFF',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date, channelId: CHANNEL_ID },
    });
  }
  await syncProgress(state);
}

/**
 * The lock screen progress notification: posted now with today's percentage,
 * and scheduled again for just after midnight so the new day starts at 0%.
 */
async function syncProgress(state: AppState): Promise<void> {
  if (Platform.OS !== 'android') return;
  if (!state.settings.lockProgress) {
    await Notifications.dismissNotificationAsync(PROGRESS_ID).catch(() => undefined);
    return;
  }
  const content = (key: string) => {
    const t = progressText(dayProgress(state, key));
    return {
      title: t.title, body: t.body, sticky: true, autoDismiss: false,
      data: { type: 'progress', day: key }, color: '#F5B40A',
    };
  };
  const now = today();
  await Notifications.scheduleNotificationAsync({ identifier: PROGRESS_ID, content: content(now), trigger: { channelId: PROGRESS_CHANNEL } });
  const next = new Date();
  next.setHours(24, 0, 5, 0);
  await Notifications.scheduleNotificationAsync({
    identifier: `${PROGRESS_ID}-next`,
    content: content(addDays(now, 1)),
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: next, channelId: PROGRESS_CHANNEL },
  });
}

interface ActionPayload {
  actionIdentifier: string;
  notificationId?: string;
  data: Record<string, unknown>;
}

/** Pull what we need out of a foreground response or a background task payload. */
export function readAction(payload: unknown): ActionPayload | null {
  const p = payload as Record<string, any> | null;
  if (!p || typeof p.actionIdentifier !== 'string') return null;
  const request = p.notification?.request;
  const data = request?.content?.data ?? p.data ?? {};
  let parsed = data;
  if (typeof data?.dataString === 'string') {
    try { parsed = JSON.parse(data.dataString); } catch { /* keep raw */ }
  }
  return { actionIdentifier: p.actionIdentifier, notificationId: request?.identifier, data: parsed };
}

/**
 * Handle "Mark done" / "In 1 hour". Works with the app closed: it reads and
 * writes storage directly. Returns true when the habit data changed.
 */
export async function handleAction(a: ActionPayload): Promise<boolean> {
  const habitId = typeof a.data.habitId === 'string' ? a.data.habitId : undefined;
  const day = typeof a.data.day === 'string' ? a.data.day : today();
  if (a.notificationId) await Notifications.dismissNotificationAsync(a.notificationId).catch(() => undefined);
  if (!habitId) return false;
  // Past days are locked: a reminder tapped after midnight changes nothing.
  if (isLocked(day, today())) return false;

  const state = await loadState();
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit) return false;

  if (a.actionIdentifier === ACTION_DONE) {
    if (isDone(habit, day)) return false;
    const next = { ...state, habits: state.habits.map((h) => (h.id === habitId ? setValue(h, day, goal(h, day), today()) : h)) };
    await saveState(next);
    await syncReminders(next);
    return true;
  }
  if (a.actionIdentifier === ACTION_SNOOZE) {
    await setupNotifications();
    await Notifications.scheduleNotificationAsync({
      identifier: `s:${habitId}:${Date.now()}`,
      content: {
        title: `${iconText(habit.emoji)} ${habit.name}`.trim(),
        body: 'Here is the reminder you asked for.',
        data: { type: 'reminder', habitId, day },
        categoryIdentifier: CATEGORY_HABIT,
        color: '#7C5CFF',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3600, channelId: CHANNEL_ID },
    });
  }
  return false;
}
