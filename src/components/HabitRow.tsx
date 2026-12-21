import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { DayKey, Habit } from '../lib/types';
import { actions, useAppState } from '../lib/store';
import { currentStreak, isDone, isSkipped, progress, weekCount } from '../lib/habits';
import { useTheme, tint } from '../lib/theme';
import { ProgressRing } from './ProgressRing';
import { today } from '../lib/dates';

function formatAmount(n: number): string {
  return n >= 10000 ? `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k` : String(n);
}

export function HabitRow({ habit, day, onOpenDay }: { habit: Habit; day: DayKey; onOpenDay: (id: string) => void }) {
  const t = useTheme();
  const { settings } = useAppState();
  const done = isDone(habit, day);
  const skipped = isSkipped(habit, day);
  const p = progress(habit, day);
  const streak = currentStreak(habit, day <= today() ? day : today(), settings.weekStart);

  const parts: string[] = [];
  if (habit.kind === 'count') parts.push(`${formatAmount(skipped ? 0 : habit.log[day]?.value ?? 0)} / ${formatAmount(habit.target)} ${habit.unit}`);
  if (habit.frequency.type === 'perWeek') parts.push(`${weekCount(habit, day, settings.weekStart)} of ${habit.frequency.times} this week`);
  if (streak.count > 0) parts.push(`🔥 ${streak.count}${streak.unit === 'week' ? 'w' : 'd'}`);
  if (skipped) parts.push('Rest day');

  const onCheck = () => {
    if (habit.kind === 'count' && !done && habit.target > 20) return onOpenDay(habit.id);
    if (habit.kind === 'count' && !done) actions.increment(habit.id, day, 1);
    else actions.toggle(habit.id, day);
    const finishing = !done && (habit.kind === 'check' || (habit.log[day]?.value ?? 0) + 1 >= habit.target);
    if (finishing) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.selectionAsync();
  };

  return (
    <Pressable
      onPress={() => router.push(`/habit/${habit.id}`)}
      onLongPress={() => onOpenDay(habit.id)}
      style={({ pressed }) => [styles.row, {
        backgroundColor: done ? tint(habit.color, 0.14, t.card) : t.card,
        borderColor: done ? tint(habit.color, 0.4, t.card) : t.border,
        opacity: pressed ? 0.85 : skipped ? 0.6 : 1,
      }]}
    >
      <View style={[styles.icon, { backgroundColor: tint(habit.color, 0.2, t.card) }]}>
        <Text style={{ fontSize: 24 }}>{habit.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={[styles.name, { color: t.text, textDecorationLine: done ? 'line-through' : 'none' }]}>
          {habit.name}
        </Text>
        {parts.length > 0 && <Text numberOfLines={1} style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>{parts.join('  ·  ')}</Text>}
      </View>
      <Pressable onPress={onCheck} onLongPress={() => onOpenDay(habit.id)} hitSlop={10}>
        <ProgressRing size={46} stroke={4} progress={p} color={habit.color} track={t.empty}>
          <View style={[styles.check, { backgroundColor: done ? habit.color : 'transparent' }]}>
            <Text style={{ color: done ? '#fff' : t.muted, fontSize: done ? 20 : 13, fontWeight: '800' }}>
              {done ? '✓' : habit.kind === 'count' ? `${Math.round(p * 100)}%` : skipped ? '–' : ''}
            </Text>
          </View>
        </ProgressRing>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '700' },
  check: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
