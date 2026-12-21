import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { DayKey, Habit } from '../lib/types';
import { addDays, fromKey, MONTHS, startOfWeek, toKey, today, WEEKDAY_LETTER } from '../lib/dates';
import { isDone, isScheduled, isSkipped, progress } from '../lib/habits';
import { FONTS, tint, useTheme } from '../lib/theme';

/**
 * Contribution-style grid, one column per week. `value` returns 0…1 for a day,
 * or null when nothing was due (drawn empty).
 */
export function Heatmap({ value, color, weeks = 18, weekStart, cell = 14 }: {
  value: (k: DayKey) => number | null; color: string; weeks?: number; weekStart: 0 | 1; cell?: number;
}) {
  const t = useTheme();
  const todayKey = today();
  const first = addDays(startOfWeek(todayKey, weekStart), -7 * (weeks - 1));
  const cols: DayKey[][] = [];
  for (let w = 0; w < weeks; w++) cols.push(Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)));
  const gap = 3;
  return (
    <View>
      <View style={{ flexDirection: 'row', gap, justifyContent: 'center' }}>
        <View style={{ gap, marginRight: 3 }}>
          {cols[0].map((k, i) => (
            <Text key={k} style={[styles.axis, { color: t.faint, height: cell, lineHeight: cell, opacity: i % 2 === 0 ? 1 : 0 }]}>
              {WEEKDAY_LETTER[fromKey(k).getDay()]}
            </Text>
          ))}
        </View>
        {cols.map((col) => (
          <View key={col[0]} style={{ gap }}>
            {col.map((k) => {
              const v = k > todayKey ? null : value(k);
              const bg = k > todayKey ? 'transparent' : v === null ? t.empty : v > 0 ? tint(color, 0.3 + 0.7 * v, t.card) : t.empty;
              return (
                <View key={k} style={{
                  width: cell, height: cell, borderRadius: 4, backgroundColor: bg,
                  borderWidth: k === todayKey ? 1.5 : 0, borderColor: t.text, opacity: v === null && k <= todayKey ? 0.5 : 1,
                }} />
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <Text style={[styles.legendText, { color: t.faint }]}>Less</Text>
        {[0, 0.35, 0.6, 0.8, 1].map((v) => (
          <View key={v} style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: v === 0 ? t.empty : tint(color, 0.3 + 0.7 * v, t.card) }} />
        ))}
        <Text style={[styles.legendText, { color: t.faint }]}>More</Text>
      </View>
    </View>
  );
}

export function habitHeatValue(habit: Habit) {
  return (k: DayKey): number | null => {
    if (k < habit.createdAt) return null;
    if (isSkipped(habit, k)) return null;
    const p = progress(habit, k);
    if (p > 0) return p;
    return isScheduled(habit, k) ? 0 : null;
  };
}

/** Month calendar. Tap a day to tick it; long-press for amount, rest day and note. */
export function MonthCalendar({ habit, weekStart, onTap, onLongPress }: {
  habit: Habit; weekStart: 0 | 1; onTap: (k: DayKey) => void; onLongPress: (k: DayKey) => void;
}) {
  const t = useTheme();
  const todayKey = today();
  const [month, setMonth] = useState(() => {
    const d = fromKey(todayKey);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const gridStart = startOfWeek(toKey(month), weekStart);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const rows = [0, 1, 2, 3, 4, 5].map((r) => cells.slice(r * 7, r * 7 + 7)).filter((r) => r.some((k) => fromKey(k).getMonth() === month.getMonth()));
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const now = fromKey(todayKey);
  const isCurrentMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const doneInMonth = cells.filter((k) => fromKey(k).getMonth() === month.getMonth() && isDone(habit, k)).length;

  return (
    <View>
      <View style={styles.monthHeader}>
        <Pressable onPress={() => shift(-1)} hitSlop={12} style={[styles.navBtn, { backgroundColor: t.cardAlt }]}>
          <Ionicons name="chevron-back" size={18} color={t.text} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: t.text, fontFamily: FONTS.bold, fontSize: 16 }}>{MONTHS[month.getMonth()]} {month.getFullYear()}</Text>
          <Text style={{ color: t.muted, fontFamily: FONTS.regular, fontSize: 12 }}>{doneInMonth} completed</Text>
        </View>
        <Pressable onPress={() => shift(1)} disabled={isCurrentMonth} hitSlop={12} style={[styles.navBtn, { backgroundColor: t.cardAlt, opacity: isCurrentMonth ? 0.3 : 1 }]}>
          <Ionicons name="chevron-forward" size={18} color={t.text} />
        </Pressable>
      </View>
      <View style={styles.week}>
        {cells.slice(0, 7).map((k) => (
          <Text key={k} style={[styles.dow, { color: t.faint }]}>{WEEKDAY_LETTER[fromKey(k).getDay()]}</Text>
        ))}
      </View>
      {rows.map((row) => (
        <View key={row[0]} style={styles.week}>
          {row.map((k, i) => {
            const inMonth = fromKey(k).getMonth() === month.getMonth();
            const future = k > todayKey;
            const done = isDone(habit, k);
            const p = progress(habit, k);
            const skipped = isSkipped(habit, k);
            const scheduled = isScheduled(habit, k);
            // Join neighbouring done days into a pill, like a chain.
            const prevDone = i > 0 && isDone(habit, row[i - 1]) && fromKey(row[i - 1]).getMonth() === month.getMonth();
            const nextDone = i < 6 && isDone(habit, row[i + 1]) && fromKey(row[i + 1]).getMonth() === month.getMonth();
            return (
              <Pressable key={k} disabled={!inMonth || future} onPress={() => onTap(k)} onLongPress={() => onLongPress(k)} style={styles.dayCell}>
                {done && inMonth && (
                  <View style={[styles.chain, {
                    backgroundColor: tint(habit.color, 0.25, t.card),
                    left: prevDone ? 0 : '50%', right: nextDone ? 0 : '50%',
                  }]} />
                )}
                <View style={[styles.dayCircle, {
                  backgroundColor: done ? habit.color : p > 0 ? tint(habit.color, 0.3, t.card) : 'transparent',
                  borderColor: k === todayKey && !done ? habit.color : 'transparent',
                  opacity: inMonth ? 1 : 0,
                }]}>
                  <Text style={{
                    color: done ? '#fff' : future ? t.faint : scheduled || p > 0 ? t.text : t.faint,
                    fontFamily: done ? FONTS.heavy : FONTS.medium,
                    fontSize: 14,
                    textDecorationLine: skipped ? 'line-through' : 'none',
                    opacity: future ? 0.5 : 1,
                  }}>
                    {fromKey(k).getDate()}
                  </Text>
                </View>
                <View style={[styles.dot, { backgroundColor: habit.log[k]?.note && inMonth ? t.accent : 'transparent' }]} />
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Vertical bars with labels underneath. */
export function Bars({ data, color, height = 130, highlightLast }: {
  data: { label: string; value: number; display?: string }[]; color: string; height?: number; highlightLast?: boolean;
}) {
  const t = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height }}>
      {data.map((d, i) => {
        const last = highlightLast && i === data.length - 1;
        return (
          <View key={`${d.label}${i}`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <Text style={{ color: last ? t.text : t.muted, fontFamily: FONTS.bold, fontSize: 11.5, marginBottom: 5 }}>{d.display ?? d.value}</Text>
            <View style={{
              width: '62%', height: `${Math.max(5, (d.value / max) * 72)}%`, borderRadius: 8,
              backgroundColor: d.value ? (highlightLast && !last ? tint(color, 0.45, t.card) : color) : t.empty,
            }} />
            <Text style={{ color: last ? t.text : t.faint, fontFamily: FONTS.bold, fontSize: 11.5, marginTop: 7 }}>{d.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function monthLabel(prefix: string): string {
  return MONTHS[Number(prefix.slice(5)) - 1].slice(0, 3);
}

const styles = StyleSheet.create({
  axis: { fontSize: 9, fontFamily: FONTS.bold },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 12 },
  legendText: { fontSize: 11, fontFamily: FONTS.medium, marginHorizontal: 4 },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  navBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  dow: { flex: 1, textAlign: 'center', fontSize: 11.5, fontFamily: FONTS.bold, marginBottom: 6 },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  chain: { position: 'absolute', top: 6, height: 32 },
  dayCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
});
