import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { DayKey, Habit } from '../lib/types';
import { addDays, fromKey, MONTHS, startOfWeek, toKey, today, WEEKDAY_LETTER } from '../lib/dates';
import { isDone, isScheduled, isSkipped, progress } from '../lib/habits';
import { tint, useTheme } from '../lib/theme';

/** GitHub-style grid of the last `weeks` weeks, one column per week. */
export function Heatmap({ habit, weeks = 18, weekStart }: { habit: Habit; weeks?: number; weekStart: 0 | 1 }) {
  const t = useTheme();
  const todayKey = today();
  const first = addDays(startOfWeek(todayKey, weekStart), -7 * (weeks - 1));
  const cols: DayKey[][] = [];
  for (let w = 0; w < weeks; w++) cols.push(Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)));
  return (
    <View style={{ flexDirection: 'row', gap: 3, justifyContent: 'center' }}>
      <View style={{ gap: 3, marginRight: 2 }}>
        {cols[0].map((k, i) => (
          <Text key={k} style={[styles.axis, { color: t.muted, opacity: i % 2 === 0 ? 1 : 0 }]}>
            {WEEKDAY_LETTER[fromKey(k).getDay()]}
          </Text>
        ))}
      </View>
      {cols.map((col) => (
        <View key={col[0]} style={{ gap: 3 }}>
          {col.map((k) => {
            const future = k > todayKey;
            const p = progress(habit, k);
            const bg = future || k < habit.createdAt
              ? 'transparent'
              : isSkipped(habit, k)
                ? tint(habit.color, 0.12, t.card)
                : p > 0 ? tint(habit.color, 0.35 + 0.65 * p, t.card) : t.empty;
            return <View key={k} style={[styles.cell, { backgroundColor: bg, borderWidth: k === todayKey ? 1.5 : 0, borderColor: t.text }]} />;
          })}
        </View>
      ))}
    </View>
  );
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
  const firstKey = toKey(month);
  const gridStart = startOfWeek(firstKey, weekStart);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const rows = [0, 1, 2, 3, 4, 5].map((r) => cells.slice(r * 7, r * 7 + 7)).filter((r) => r.some((k) => fromKey(k).getMonth() === month.getMonth()));
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const isCurrentMonth = month.getFullYear() === fromKey(todayKey).getFullYear() && month.getMonth() === fromKey(todayKey).getMonth();

  return (
    <View>
      <View style={styles.monthHeader}>
        <Pressable onPress={() => shift(-1)} hitSlop={12}><Text style={[styles.nav, { color: t.text }]}>‹</Text></Pressable>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{MONTHS[month.getMonth()]} {month.getFullYear()}</Text>
        <Pressable onPress={() => shift(1)} disabled={isCurrentMonth} hitSlop={12}>
          <Text style={[styles.nav, { color: t.text, opacity: isCurrentMonth ? 0.2 : 1 }]}>›</Text>
        </Pressable>
      </View>
      <View style={styles.week}>
        {cells.slice(0, 7).map((k) => (
          <Text key={k} style={[styles.dow, { color: t.muted }]}>{WEEKDAY_LETTER[fromKey(k).getDay()]}</Text>
        ))}
      </View>
      {rows.map((row) => (
        <View key={row[0]} style={styles.week}>
          {row.map((k) => {
            const inMonth = fromKey(k).getMonth() === month.getMonth();
            const future = k > todayKey;
            const done = isDone(habit, k);
            const p = progress(habit, k);
            const skipped = isSkipped(habit, k);
            const scheduled = isScheduled(habit, k);
            return (
              <Pressable
                key={k}
                disabled={!inMonth || future}
                onPress={() => onTap(k)}
                onLongPress={() => onLongPress(k)}
                style={styles.dayCell}
              >
                <View style={[styles.dayCircle, {
                  backgroundColor: done ? habit.color : p > 0 ? tint(habit.color, 0.3, t.card) : 'transparent',
                  borderColor: k === todayKey ? habit.color : 'transparent',
                  opacity: inMonth ? 1 : 0,
                }]}>
                  <Text style={{
                    color: done ? '#fff' : future ? t.border : scheduled || p > 0 ? t.text : t.muted,
                    fontWeight: done ? '800' : '500',
                    textDecorationLine: skipped ? 'line-through' : 'none',
                  }}>
                    {fromKey(k).getDate()}
                  </Text>
                </View>
                {habit.log[k]?.note ? <View style={[styles.dot, { backgroundColor: t.muted }]} /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function MonthBars({ data, color }: { data: { month: string; count: number }[]; color: string }) {
  const t = useTheme();
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 130 }}>
      {data.map((d) => (
        <View key={d.month} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
          <Text style={{ color: t.muted, fontSize: 12, marginBottom: 4 }}>{d.count}</Text>
          <View style={{ width: '70%', height: `${Math.max(4, (d.count / max) * 80)}%`, backgroundColor: d.count ? color : t.empty, borderRadius: 8 }} />
          <Text style={{ color: t.muted, fontSize: 12, marginTop: 6 }}>{MONTHS[Number(d.month.slice(5)) - 1].slice(0, 3)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { width: 13, height: 13, borderRadius: 3 },
  axis: { fontSize: 9, height: 13, lineHeight: 13 },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingHorizontal: 6 },
  nav: { fontSize: 28, fontWeight: '400', paddingHorizontal: 8 },
  week: { flexDirection: 'row' },
  dow: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', marginBottom: 4 },
  dayCell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  dayCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
});
