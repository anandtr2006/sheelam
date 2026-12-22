// "Sheelam · Progress": today's completion as a percentage in a ring. Small
// enough for the lock screen (Android 16+ and Samsung's lock screen editor) and the home screen.
import React from 'react';
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import type { AppState } from '../lib/types';
import { dayProgress } from '../lib/progress';
import { ringSvg } from '../lib/widgetSvg';

export const PROGRESS_WIDGET = 'Progress';

export function ProgressWidget({ state, day, width, height, dark }: {
  state: AppState | null; day: string; width: number; height: number; dark: boolean;
}) {
  const p = state ? dayProgress(state, day) : { done: 0, total: 0, pct: 0 };
  const all = p.total > 0 && p.done >= p.total;
  const text = (dark ? '#F1F7F5' : '#0A2F33') as `#${string}`;
  const muted = (dark ? '#8CADA9' : '#5F7774') as `#${string}`;
  const track = dark ? '#24575E' : '#DDD4C2';
  const color = all ? (dark ? '#6EDB7E' : '#34B15A') : dark ? '#F5B40A' : '#C98F00';
  const wide = width >= height * 1.6;
  const ring = Math.max(36, Math.min(height - 16, wide ? height - 16 : Math.min(width, height) - 16));
  const label = p.total ? `${p.pct}%` : '–';

  const dial = (
    <OverlapWidget style={{ width: ring, height: ring }}>
      <SvgWidget svg={ringSvg(ring, p.total ? p.done / p.total : 0, color, track)} style={{ width: ring, height: ring }} />
      <FlexWidget style={{ width: ring, height: ring, justifyContent: 'center', alignItems: 'center' }}>
        <TextWidget text={label} style={{ fontSize: Math.round(ring * 0.27), fontWeight: '700', color: text }} />
      </FlexWidget>
    </OverlapWidget>
  );

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        width: 'match_parent', height: 'match_parent', borderRadius: 22,
        backgroundColor: (dark ? 'rgba(6, 44, 49, 0.86)' : 'rgba(251, 248, 241, 0.9)') as `rgba(${number}, ${number}, ${number}, ${number})`,
        flexDirection: wide ? 'row' : 'column', justifyContent: 'center', alignItems: 'center', padding: 8,
      }}
    >
      {dial}
      {wide && (
        <FlexWidget style={{ flexDirection: 'column', marginLeft: 10 }}>
          <TextWidget text={all ? 'All done' : 'Habits today'} style={{ fontSize: 13, fontWeight: '700', color: text }} />
          <TextWidget text={p.total ? `${p.done} of ${p.total} done` : 'Nothing due'} style={{ fontSize: 12, color: muted }} />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
