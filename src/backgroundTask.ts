// Runs "Mark done" / "In 1 hour" from a notification while the app is in the
// background or closed. Must be defined at module scope, before the app loads.
import * as TaskManager from 'expo-task-manager';
import * as Notifications from 'expo-notifications';
import { BACKGROUND_TASK, handleAction, readAction } from './lib/reminders';

TaskManager.defineTask<Notifications.NotificationTaskPayload>(BACKGROUND_TASK, async ({ data, error }) => {
  if (error) return;
  const action = readAction(data);
  if (action && action.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
    await handleAction(action);
  }
});

Notifications.registerTaskAsync(BACKGROUND_TASK).catch(() => undefined);
