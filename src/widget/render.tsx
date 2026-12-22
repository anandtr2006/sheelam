// Draws the widget from saved state. Used by the widget's background task and
// by the app whenever habits change.
import React from 'react';
import { Appearance } from 'react-native';
import { requestWidgetUpdate, type WidgetInfo } from 'react-native-android-widget';
import type { AppState } from '../lib/types';
import { today } from '../lib/dates';
import { TodayWidget, WIDGET_NAME } from './TodayWidget';
import { PROGRESS_WIDGET, ProgressWidget } from './ProgressWidget';
import { LOCK_WIDGET, LockWidget } from './LockWidget';

function isDark(state: AppState | null): boolean {
  const pref = state?.settings.theme ?? 'system';
  if (pref !== 'system') return pref === 'dark';
  return Appearance.getColorScheme() !== 'light';
}

export function widgetFor(state: AppState | null, info: Pick<WidgetInfo, 'width' | 'height' | 'widgetName'>) {
  if (info.widgetName === LOCK_WIDGET) {
    return <LockWidget state={state} day={today()} width={info.width} height={info.height} />;
  }
  if (info.widgetName === PROGRESS_WIDGET) {
    return <ProgressWidget state={state} day={today()} width={info.width} height={info.height} dark={isDark(state)} />;
  }
  return <TodayWidget state={state} day={today()} width={info.width} height={info.height} dark={isDark(state)} />;
}

/** Redraw every placed Sheelam widget. Safe to call often; does nothing if none are placed. */
export async function refreshWidgets(state: AppState): Promise<void> {
  for (const widgetName of [WIDGET_NAME, PROGRESS_WIDGET, LOCK_WIDGET]) {
    await requestWidgetUpdate({
      widgetName,
      renderWidget: (info) => widgetFor(state, { ...info, widgetName }),
      widgetNotFound: () => undefined,
    });
  }
}
