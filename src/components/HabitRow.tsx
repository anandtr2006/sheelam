import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { DayKey, Habit } from '../lib/types';
import { actions, useAppState } from '../lib/store';
import { currentStreak, frequencyLabel, goal, isDone, isLocked, isSkipped, progress, stepFor, tapAmount, weekCount } from '../lib/habits';
import { FONTS, glass, tint, useTheme } from '../lib/theme';
import { Sheen } from './Glass';
import { today } from '../lib/dates';
import { CheckButton } from './CheckButton';
import { Txt } from './ui';
import { HabitIcon } from './HabitIcon';

export function formatAmount(n: number): string {
  if (n >= 10000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(n * 100) / 100);
}

export function HabitRow({ habit, day, onOpenDay }: { habit: Habit; day: DayKey; onOpenDay: (id: string) => void }) {
  const t = useTheme();
  const { settings } = useAppState();
  const done = isDone(habit, day);
  const skipped = isSkipped(habit, day);
  const p = progress(habit, day);
  const streak = currentStreak(habit, day <= today() ? day : today(), settings.weekStart);
  const value = skipped ? 0 : habit.log[day]?.value ?? 0;
  const step = stepFor(habit, day);
  const target = goal(habit, day);
  const locked = isLocked(day, today());

  let detail: string;
  if (skipped) detail = 'Rest day';
  else if (habit.kind === 'count') {
    detail = `${formatAmount(value)} / ${formatAmount(target)} ${habit.unit}`;
    if (step < target && step !== 1) detail += ` · ${formatAmount(step)} a tap`;
  }
  else if (habit.frequency.type === 'perWeek') detail = `${weekCount(habit, day, settings.weekStart)} of ${habit.frequency.times} this week`;
  else detail = frequencyLabel(habit.frequency);

  const onCheck = () => {
    if (locked) return onOpenDay(habit.id);
    if (habit.kind === 'count' && !done && target / step > 20) return onOpenDay(habit.id);
    if (habit.kind === 'count' && !done) actions.increment(habit.id, day, tapAmount(habit, day, value));
    else actions.toggle(habit.id, day);
    const finishing = !done && (habit.kind === 'check' || value + step >= target);
    if (finishing) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.selectionAsync();
  };

  const label = habit.kind === 'count' && !done && value > 0 && target <= 99 ? `${formatAmount(value)}/${target}` : undefined;

  return (
    <Pressable
      onPress={() => router.push(`/habit/${habit.id}`)}
      onLongPress={() => onOpenDay(habit.id)}
      style={({ pressed }) => [styles.row, glass(t), done && {
        backgroundColor: habit.color + (t.dark ? '24' : '22'),
        borderColor: habit.color + '55',
        borderTopColor: t.glassEdge,
      }, {
        transform: [{ scale: pressed ? 0.985 : 1 }],
        opacity: skipped ? 0.65 : 1,
      }]}
    >
      <Sheen radius={24} />
      <View style={[styles.icon, { backgroundColor: tint(habit.color, t.dark ? 0.24 : 0.17, t.card) }]}>
        <HabitIcon icon={habit.emoji} size={30} color={habit.color} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="heading" numberOfLines={1}>{habit.name}</Txt>
        <View style={styles.meta}>
          <Txt variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{detail}</Txt>
          {streak.count > 0 && (
            <View style={[styles.streak, { backgroundColor: tint('#FF8A4C', t.dark ? 0.2 : 0.14, t.card) }]}>
              <Ionicons name="flame" size={12} color="#FF8A4C" />
              <Text style={{ color: '#FF8A4C', fontFamily: FONTS.bold, fontSize: 12 }}>
                {streak.count}{streak.unit === 'week' ? 'w' : ''}
              </Text>
            </View>
          )}
        </View>
        {habit.kind === 'count' && !skipped && (
          <View style={[styles.bar, { backgroundColor: tint(habit.color, 0.18, t.card) }]}>
            <View style={{ width: `${Math.round(p * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: habit.color }} />
          </View>
        )}
      </View>
      {locked && (
        <View style={[styles.lock, { backgroundColor: t.glassStrong, borderColor: t.glassBorder }]}>
          <Ionicons name="lock-closed" size={11} color={t.muted} />
        </View>
      )}
      <View style={{ opacity: locked ? 0.55 : 1 }}>
      <CheckButton
        color={habit.color}
        progress={p}
        done={done}
        skipped={skipped}
        label={label}
        onPress={onCheck}
        onLongPress={() => onOpenDay(habit.id)}
      />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingLeft: 14, paddingRight: 16, borderRadius: 24 },
  icon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  lock: { position: 'absolute', right: 10, top: 10, width: 20, height: 20, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  bar: { height: 5, borderRadius: 3, overflow: 'hidden', marginTop: 4, marginRight: 6 },
});
