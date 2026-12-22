// The "Today" home screen widget: one row per habit (icon and name), with a
// circle for each of today's check-ins on the right. Tap a circle to fill it.
import React from 'react';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import { icons } from 'lucide';
import type { AppState, Habit } from '../lib/types';
import { fromKey, MONTHS, WEEKDAY_SHORT } from '../lib/dates';
import { daySummary, goal, isDone, isSkipped, showsOnDay, slotsOf } from '../lib/habits';
import { widgetLucide } from '../lib/icons';
import { barSvg, iconSvg, ringSvg, slotSvg, type IconNode } from '../lib/widgetSvg';

export const WIDGET_NAME = 'Today';

type Hex = `#${string}`;
type Color = Hex | `rgba(${number}, ${number}, ${number}, ${number})`;
const LUCIDE = icons as unknown as Record<string, IconNode>;

const DARK = { bg: '#062C31' as Hex, bg2: '#0B3D44' as Hex, text: '#F1F7F5' as Hex, muted: '#8CADA9' as Hex, track: '#24575E', tick: '#062C31', accent: '#F5B40A' as Hex, leaf: '#6EDB7E', tile: 0.2 };
const LIGHT = { bg: '#FBF8F1' as Hex, bg2: '#F1EBDD' as Hex, text: '#0A2F33' as Hex, muted: '#5F7774' as Hex, track: '#DDD4C2', tick: '#FFFFFF', accent: '#C98F00' as Hex, leaf: '#34B15A', tile: 0.16 };
type Palette = typeof DARK;

export const LAYOUT = { pad: 16, header: 46, headerGap: 8, minRow: 26, minGap: 4, row: 30, rowGap: 6, icon: 28, slot: 22, slotGap: 5, nameMin: 84 };

function tint(hex: string, a: number): Color {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** How many slot circles of a size fit on the right of a row. */
export function slotsThatFit(width: number, size: number = LAYOUT.slot, gap: number = LAYOUT.slotGap, icon: number = LAYOUT.icon): number {
  const L = LAYOUT;
  const free = width - L.pad * 2 - icon - 10 - L.nameMin;
  return Math.max(3, Math.floor((free + gap) / (size + gap)));
}

/** Smaller circles when a habit has a few more check-ins than fit at full size. */
export const SMALL_SLOT = { size: 16, gap: 4 };

/** How many habit rows fit under the header. */
export function rowsThatFit(height: number): number {
  const L = LAYOUT;
  // Rows shrink to a compact size before any habit is hidden.
  return Math.max(1, Math.floor((height - L.pad * 2 - L.header - L.headerGap + L.minGap) / (L.minRow + L.minGap)));
}

/** Sizes for one row. With few habits, rows grow to fill the widget's height. */
export interface Sizes { row: number; rowGap: number; icon: number; glyph: number; emoji: number; font: number; slot: number; gap: number; scale: number }

export function rowSizes(height: number, rows: number): Sizes {
  const L = LAYOUT;
  const free = height - L.pad * 2 - L.header - L.headerGap;
  const per = rows > 0 ? free / rows : L.row + L.rowGap;
  const gap = per >= L.row + L.rowGap ? L.rowGap : L.minGap;
  const scale = Math.max(L.minRow / L.row, Math.min(1.7, (per - gap) / L.row));
  // Icons and circles grow most; text grows less so names still fit on narrow widgets.
  const r = (n: number, cap: number) => Math.round(n * Math.min(scale, cap));
  return {
    row: Math.floor(per - gap), rowGap: gap, icon: r(L.icon, 1.4), glyph: r(22, 1.4), emoji: r(19, 1.4),
    font: r(14, 1.15), slot: r(L.slot, 1.5), gap: r(L.slotGap, 1.3), scale: Math.min(scale, 1.4),
  };
}

function Icon({ habit, p, z }: { habit: Habit; p: Palette; z: Sizes }) {
  const name = widgetLucide(habit.emoji);
  const node = name ? LUCIDE[name] : undefined;
  const S = z.icon;
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ width: S, height: S, borderRadius: Math.round(9 * z.scale), backgroundColor: tint(habit.color, p.tile), justifyContent: 'center', alignItems: 'center' }}
    >
      {node ? (
        <SvgWidget svg={iconSvg(node, habit.color, z.glyph)} style={{ width: z.glyph, height: z.glyph }} />
      ) : (
        <TextWidget text={habit.emoji} style={{ fontSize: z.emoji }} />
      )}
    </FlexWidget>
  );
}

function Slot({ habit, day, i, fill, p, skipped, size, gap, height }: {
  habit: Habit; day: string; i: number; fill: number; p: Palette; skipped: boolean; size: number; gap: number; height: number;
}) {
  const S = size;
  return (
    <FlexWidget
      clickAction="SLOT"
      clickActionData={{ id: habit.id, day, i }}
      accessibilityLabel={`${habit.name}, check-in ${i + 1}${fill >= 1 ? ', done' : ''}`}
      style={{ width: S + gap, height, justifyContent: 'center', alignItems: 'flex-end' }}
    >
      <SvgWidget svg={slotSvg({ size: S, fill, color: habit.color, track: p.track, tick: p.tick, skipped })} style={{ width: S, height: S }} />
    </FlexWidget>
  );
}

function Row({ habit, day, p, width, z }: { habit: Habit; day: string; p: Palette; width: number; z: Sizes }) {
  const { count, fills } = slotsOf(habit, day);
  // Biggest circles that fit this habit's check-ins: row size, then normal, then small, then a bar.
  const sizes = [
    { size: z.slot, gap: z.gap },
    { size: LAYOUT.slot, gap: LAYOUT.slotGap },
    { size: SMALL_SLOT.size, gap: SMALL_SLOT.gap },
  ];
  const fit = sizes.find((c) => count <= slotsThatFit(width, c.size, c.gap, z.icon));
  const maxSlots = slotsThatFit(width, LAYOUT.slot, LAYOUT.slotGap, z.icon);
  const skipped = isSkipped(habit, day);
  const done = isDone(habit, day);
  let right: React.ReactElement;
  if (fit) {
    right = (
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
        {fills.map((f, i) => <Slot key={i} habit={habit} day={day} i={i} fill={f} p={p} skipped={skipped} size={fit.size} gap={fit.gap} height={z.row} />)}
      </FlexWidget>
    );
  } else {
    // Too many check-ins for circles: a progress bar, the count, and one circle for the next check-in.
    const filled = fills.filter((f) => f >= 1).length;
    const next = done ? count - 1 : Math.min(count - 1, filled);
    const barW = Math.max(30, (maxSlots - 1) * (LAYOUT.slot + LAYOUT.slotGap) - 44);
    const value = habit.log[day]?.skipped ? 0 : habit.log[day]?.value ?? 0;
    right = (
      <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
        <SvgWidget svg={barSvg(barW, 6, value / goal(habit, day), habit.color, p.track)} style={{ width: barW, height: 6 }} />
        <TextWidget text={`${Math.round(value * 10) / 10}/${goal(habit, day)}`} style={{ fontSize: 11, color: p.muted, fontWeight: '600', marginLeft: 6, marginRight: 2 }} />
        <Slot habit={habit} day={day} i={next} fill={done ? 1 : 0} p={p} skipped={skipped} size={LAYOUT.slot} gap={LAYOUT.slotGap} height={z.row} />
      </FlexWidget>
    );
  }
  return (
    <FlexWidget style={{ width: 'match_parent', height: z.row, flexDirection: 'row', alignItems: 'center', marginBottom: z.rowGap }}>
      <Icon habit={habit} p={p} z={z} />
      <FlexWidget clickAction="OPEN_APP" style={{ flex: 1, height: z.row, justifyContent: 'center', marginLeft: Math.round(10 * Math.min(z.scale, 1.4)), marginRight: 4 }}>
        <TextWidget
          text={habit.name}
          maxLines={1}
          truncate="END"
          style={{ fontSize: z.font, fontWeight: '700', color: done || skipped ? p.muted : p.text }}
        />
      </FlexWidget>
      {right}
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

  const fit = rowsThatFit(height);
  const shown = habits.length > fit ? habits.slice(0, Math.max(1, fit - 1)) : habits;
  const extra = habits.length - shown.length;
  const z = rowSizes(height, shown.length + (extra > 0 ? 1 : 0));

  return (
    <FlexWidget
      style={{
        width: 'match_parent', height: 'match_parent', borderRadius: 26, padding: LAYOUT.pad,
        backgroundGradient: { from: p.bg2, to: p.bg, orientation: 'TL_BR' },
        flexDirection: 'column',
      }}
    >
      <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', height: LAYOUT.header, flexDirection: 'row', alignItems: 'center', marginBottom: LAYOUT.headerGap }}>
        <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
          <TextWidget text={`${WEEKDAY_SHORT[d.getDay()].toUpperCase()} · ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toUpperCase()}`} style={{ fontSize: 11, color: p.accent, fontWeight: '700', letterSpacing: 0.08 }} />
          <TextWidget
            text={summary.total === 0 ? 'A free day' : allDone ? 'All done 🎉' : `${summary.done} of ${summary.total} done`}
            style={{ fontSize: 17, color: p.text, fontWeight: '700' }}
          />
        </FlexWidget>
        <SvgWidget svg={ringSvg(28, summary.total ? summary.done / summary.total : 0, allDone ? p.leaf : p.accent, p.track)} style={{ width: 28, height: 28 }} />
      </FlexWidget>

      {habits.length === 0 ? (
        <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', flex: 1, justifyContent: 'center' }}>
          <TextWidget text={state && state.habits.length ? 'Nothing due today. Enjoy it.' : 'Tap to add your first habit'} style={{ fontSize: 13, color: p.muted }} />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'column' }}>
          {shown.map((h) => <Row key={h.id} habit={h} day={day} p={p} width={width} z={z} />)}
          {extra > 0 && (
            <FlexWidget clickAction="OPEN_APP" style={{ width: 'match_parent', height: z.row, flexDirection: 'row', alignItems: 'center' }}>
              <TextWidget text={`+${extra} more · open Sheelam`} style={{ fontSize: 12, color: p.muted, fontWeight: '600' }} />
            </FlexWidget>
          )}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}
