// Runs when Android asks the widget to draw itself or when a habit icon is tapped,
// even while the app is closed.
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { loadState, saveState } from '../lib/storage';
import { today } from '../lib/dates';
import { isLocked, widgetTap } from '../lib/habits';
import { syncReminders } from '../lib/reminders';
import { widgetFor } from './render';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const { widgetInfo, widgetAction, clickAction, clickActionData, renderWidget } = props;
  if (widgetAction === 'WIDGET_DELETED') return;

  let state = await loadState();
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'CHECK_IN') {
    const id = typeof clickActionData?.id === 'string' ? clickActionData.id : undefined;
    const day = typeof clickActionData?.day === 'string' ? clickActionData.day : '';
    const now = today();
    // A widget still showing yesterday after midnight: past days are locked, so just redraw.
    if (id && !isLocked(day, now)) {
      state = { ...state, habits: state.habits.map((h) => (h.id === id ? widgetTap(h, now) : h)) };
      await saveState(state);
      await syncReminders(state).catch(() => undefined);
    }
  }
  renderWidget(widgetFor(state, widgetInfo));
}
