// "Sheelam · Today %" for the lock screen: a translucent pill with white text
// and a small white ring, in the style of One UI's own lock screen widgets.
import React from 'react';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import type { AppState } from '../lib/types';
import { dayProgress } from '../lib/progress';
import { ringSvg } from '../lib/widgetSvg';

export const LOCK_WIDGET = 'Lock';

export function LockWidget({ state, day, height }: { state: AppState | null; day: string; width: number; height: number }) {
  const p = state ? dayProgress(state, day) : { done: 0, total: 0, pct: 0 };
  const all = p.total > 0 && p.done >= p.total;
  const ring = Math.max(26, Math.min(40, Math.round(height * 0.62)));
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        width: 'match_parent', height: 'match_parent', borderRadius: Math.round(Math.min(26, height / 2.2)),
        backgroundColor: 'rgba(0, 0, 0, 0.25)',
        flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 12,
      }}
    >
      <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
        <TextWidget text="Habits" style={{ fontSize: 12, color: '#FFFFFF' }} />
        <TextWidget
          text={p.total === 0 ? 'Free day' : all ? 'All done' : `${p.pct}% done`}
          style={{ fontSize: 17, color: '#FFFFFF', fontWeight: '500' }}
        />
      </FlexWidget>
      <SvgWidget svg={ringSvg(ring, p.total ? p.done / p.total : 0, '#FFFFFF', 'rgba(255,255,255,0.32)')} style={{ width: ring, height: ring }} />
    </FlexWidget>
  );
}
