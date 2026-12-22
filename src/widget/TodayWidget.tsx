// The "Today" home screen widget: today's habits as icons with progress rings.
// Tap a habit to check in, tap the header to open Sheelam.
import React from 'react';
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { icons } from 'lucide';
import type { AppState, Habit } from '../lib/types';
import { fromKey, MONTHS, WEEKDAY_SHORT } from '../lib/dates';
import { daySummary, isDone, isSkipped, progress, showsOnDay } from '../lib/habits';
import { widgetLucide } from '../lib/icons';
import { bubbleSvg, ringSvg, type IconNode } from '../lib/widgetSvg';

export const WIDGET_NAME = 'Today';

type Hex = `#${string}`;
const LUCIDE = icons as unknown as Record<string, IconNode>;

const DARK = { bg: '#062C31' as Hex, bg2: '#0A3A40' as Hex, text: '#F1F7F5' as Hex, muted: '#8CADA9' as Hex, track: '#1C4D54', fill: '#0D3B41', accent: '#F5B40A', leaf: '#6EDB7E' };
const LIGHT = { bg: '#FBF8F1' as Hex, bg2: '#F1EBDD' as Hex, text: '#0A2F33' as Hex, muted: '#5F7774' as Hex, track: '#E6DECD', fill: '#FFFFFF', accent: '#E9A800', leaf: '#34B15A' };
type Palette = typeof DARK;

const BUBBLE = 46;
const GAP = 8;

function Bubble({ habit, day, p }: { habit: Habit; day: string; p: Palette }) {
  const done = isDone(habit, day);
  const skipped = isSkipped(habit, day);
  const name = widgetLucide(habit.emoji);
  const node = name ? LUCIDE[name] : undefined;
  const svg = bubbleSvg({
    size: BUBBLE, progress: progress(habit, day), color: habit.color, track: p.track, fill: p.fill,
    done, skipped, icon: node, doneIconColor: '#062C31',
  });
  return (
    <FlexWidget
      clickAction="CHECK_IN"
      clickActionData={{ id: habit.id, day }}
      accessibilityLabel={`${habit.name}${done ? ', done' : ''}`}
      style={{ width: BUBBLE, height: BUBBLE, marginRight: GAP, marginBottom: GAP }}
    >
      <OverlapWidget style={{ width: BUBBLE, height: BUBBLE }}>
        <SvgWidget svg={svg} style={{ width: BUBBLE, height: BUBBLE }} />
        {!node && (
          <FlexWidget style={{ width: BUBBLE, height: BUBBLE, justifyContent: 'center', alignItems: 'center' }}>
            <TextWidget text={habit.emoji} style={{ fontSize: 20, textAlign: 'center' }} />
          </FlexWidget>
        )}
      </OverlapWidget>
    </FlexWidget>
  );
}

export function TodayWidget({ state, day, width, height, dark }: {
  state: AppState | null; day: string; width: number; height: number; dark: boolean;
}) {
  const p = dark ? DARK : LIGHT;
  const ws = state?.settings.weekStart ?? 1;
  const habits = (state?.habits ?? [])
    .filter((h) => showsOnDay(h, day, ws))
    .sort((a, b) => {
      // To do first, then done; keep the app's order inside each group.
      const da = isDone(a, day) || isSkipped(a, day) ? 1 : 0;
      const db = isDone(b, day) || isSkipped(b, day) ? 1 : 0;
      return da - db || a.order - b.order;
    });
  const summary = state ? daySummary(state.habits, day, ws) : { done: 0, total: 0 };
  const d = fromKey(day);
  const allDone = summary.total > 0 && summary.done === summary.total;

  const cols = Math.max(1, Math.floor((width - 28 + GAP) / (BUBBLE + GAP)));
  const rows = Math.max(1, Math.floor((height - 64 + GAP) / (BUBBLE + GAP)));
  const room = cols * rows;
  const shown = habits.length > room ? habits.slice(0, room - 1) : habits;
  const extra = habits.length - shown.length;
  const gridRows: Habit[][] = [];
  for (let i = 0; i < shown.length; i += cols) gridRows.push(shown.slice(i, i + cols));

  return (
    <FlexWidget
      style={{
        width: 'match_parent', height: 'match_parent', borderRadius: 26, padding: 14,
        backgroundGradient: { from: p.bg2, to: p.bg, orientation: 'TL_BR' },
        flexDirection: 'column',
      }}
    >
      <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
        <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
          <TextWidget text={`${WEEKDAY_SHORT[d.getDay()].toUpperCase()} · ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toUpperCase()}`} style={{ fontSize: 11, color: p.accent as Hex, fontWeight: '700' }} />
          <TextWidget
            text={summary.total === 0 ? 'A free day' : allDone ? 'All done 🎉' : `${summary.done} of ${summary.total} done`}
            style={{ fontSize: 16, color: p.text, fontWeight: '700' }}
          />
        </FlexWidget>
        <SvgWidget svg={ringSvg(30, summary.total ? summary.done / summary.total : 0, allDone ? p.leaf : p.accent, p.track)} style={{ width: 30, height: 30 }} />
      </FlexWidget>

      {habits.length === 0 ? (
        <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', flex: 1, justifyContent: 'center' }}>
          <TextWidget text={state && state.habits.length ? 'Nothing due today. Enjoy it.' : 'Tap to add your first habit'} style={{ fontSize: 13, color: p.muted }} />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ flexDirection: 'column' }}>
          {gridRows.map((row, i) => (
            <FlexWidget key={i} style={{ flexDirection: 'row' }}>
              {row.map((h) => <Bubble key={h.id} habit={h} day={day} p={p} />)}
              {i === gridRows.length - 1 && extra > 0 && (
                <FlexWidget clickAction="OPEN_APP" style={{ width: BUBBLE, height: BUBBLE, borderRadius: BUBBLE / 2, backgroundColor: p.fill as Hex, justifyContent: 'center', alignItems: 'center' }}>
                  <TextWidget text={`+${extra}`} style={{ fontSize: 14, color: p.muted, fontWeight: '700' }} />
                </FlexWidget>
              )}
            </FlexWidget>
          ))}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
