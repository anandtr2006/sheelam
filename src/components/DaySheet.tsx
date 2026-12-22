// Bottom sheet for one habit on one day: amount, done, rest day and a note.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { DayKey } from '../lib/types';
import { actions, useHabit } from '../lib/store';
import { fromKey, today, WEEKDAY_SHORT, MONTHS } from '../lib/dates';
import { goal, isDone, isLocked, isSkipped, stepOf } from '../lib/habits';
import { FONTS, tint, useTheme } from '../lib/theme';
import { Button, Chip, ToggleRow, Txt } from './ui';
import { Sheen } from './Glass';
import { ProgressRing } from './ProgressRing';
import { formatAmount } from './HabitRow';

export function dayLabel(key: DayKey): string {
  if (key === today()) return 'Today';
  const d = fromKey(key);
  return `${WEEKDAY_SHORT[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

export function DaySheet({ habitId, day, onClose }: { habitId?: string; day: DayKey; onClose: () => void }) {
  const t = useTheme();
  const habit = useHabit(habitId);
  const entry = habit?.log[day];
  const [note, setNote] = useState(entry?.note ?? '');
  const [text, setText] = useState(String(entry?.value ?? 0));

  useEffect(() => {
    setNote(habit?.log[day]?.note ?? '');
    setText(String(habit?.log[day]?.value ?? 0));
    // Only reset when a different habit or day is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [habitId, day]);

  if (!habit) return null;
  const done = isDone(habit, day);
  const skipped = isSkipped(habit, day);
  const value = skipped ? 0 : entry?.value ?? 0;
  const locked = isLocked(day, today());

  const close = () => {
    if (!locked && (note.trim() || undefined) !== (habit.log[day]?.note || undefined)) actions.setNote(habit.id, day, note);
    onClose();
  };
  const set = (v: number) => {
    const n = Math.max(0, v);
    actions.setValue(habit.id, day, n);
    setText(String(n));
    if (n >= goal(habit) && value < goal(habit)) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.selectionAsync();
  };
  const step = stepOf(habit);
  const steps = step > 1 ? [step, step * 2].filter((s) => s < habit.target) : habit.target <= 20 ? [1, 2, 5] : [Math.round(habit.target / 10), Math.round(habit.target / 4), Math.round(habit.target / 2)];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { backgroundColor: t.sheet, borderWidth: 1, borderColor: t.glassBorder, borderTopColor: t.glassEdge }]}>
          <Sheen radius={30} strength={0.7} />
          <View style={[styles.handle, { backgroundColor: t.empty }]} />
          <View style={styles.head}>
            <View style={[styles.icon, { backgroundColor: tint(habit.color, t.dark ? 0.24 : 0.17, t.card) }]}>
              <Text style={{ fontSize: 26 }}>{habit.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="label" color={habit.color}>{dayLabel(day)}</Txt>
              <Txt variant="title" numberOfLines={1}>{habit.name}</Txt>
            </View>
          </View>

          {locked ? (
            <View style={{ gap: 12, marginVertical: 8 }}>
              <View style={[styles.lockedCard, { backgroundColor: t.glass, borderColor: t.glassBorder }]}>
                <Ionicons
                  name={skipped ? 'cafe' : done ? 'checkmark-circle' : 'close-circle'}
                  size={30}
                  color={skipped ? '#A78BFA' : done ? habit.color : t.faint}
                />
                <View style={{ flex: 1 }}>
                  <Txt variant="heading">
                    {skipped ? 'Rest day' : done ? 'Done' : habit.kind === 'count' && value > 0 ? 'Partly done' : 'Not done'}
                  </Txt>
                  {habit.kind === 'count' && !skipped && (
                    <Txt variant="caption">{formatAmount(value)} of {formatAmount(habit.target)} {habit.unit}</Txt>
                  )}
                </View>
              </View>
              {entry?.note ? <Txt style={{ fontStyle: 'italic' }}>“{entry.note}”</Txt> : null}
              <View style={styles.lockLine}>
                <Ionicons name="lock-closed" size={15} color={t.muted} />
                <Txt variant="caption" style={{ flex: 1 }}>This day is locked. Each day closes at midnight, so only today can be changed.</Txt>
              </View>
              <Button title="Close" kind="secondary" onPress={close} />
            </View>
          ) : (<>
          {habit.kind === 'count' ? (
            <View style={{ gap: 16, alignItems: 'center', marginVertical: 8 }}>
              <View style={styles.stepper}>
                <Pressable onPress={() => set(value - step)} style={[styles.round, { backgroundColor: t.cardAlt }]}>
                  <Ionicons name="remove" size={26} color={t.text} />
                </Pressable>
                <ProgressRing size={132} stroke={10} progress={Math.min(1, value / goal(habit))} color={habit.color} track={tint(habit.color, 0.18, t.card)}>
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    onEndEditing={() => set(Number(text.replace(',', '.')) || 0)}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    style={{ color: t.text, fontFamily: FONTS.heavy, fontSize: 34, textAlign: 'center', minWidth: 90, padding: 0 }}
                  />
                  <Txt variant="caption">of {formatAmount(habit.target)} {habit.unit}</Txt>
                </ProgressRing>
                <Pressable onPress={() => set(value + step)} style={[styles.round, { backgroundColor: habit.color }]}>
                  <Ionicons name="add" size={26} color="#fff" />
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {[...new Set(steps)].filter((s) => s > 0).map((s) => (
                  <Chip key={s} label={`+${formatAmount(s)}`} selected={false} onPress={() => set(value + s)} />
                ))}
                <Chip icon="checkmark" label="Complete" selected={done} color={habit.color} onPress={() => set(habit.target)} />
              </View>
            </View>
          ) : (
            <View style={{ marginVertical: 8 }}>
              <Button
                title={done ? 'Done' : 'Mark as done'}
                icon={done ? 'checkmark-circle' : 'ellipse-outline'}
                color={habit.color}
                kind={done ? 'primary' : 'secondary'}
                onPress={() => {
                  actions.toggle(habit.id, day);
                  if (!done) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }}
              />
            </View>
          )}

          <ToggleRow
            icon="cafe"
            iconColor="#A78BFA"
            title="Rest day"
            subtitle="Skip without breaking your streak"
            value={skipped}
            onChange={(v) => actions.setSkipped(habit.id, day, v)}
          />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note. How did it go?"
            placeholderTextColor={t.faint}
            selectionColor={t.accent}
            multiline
            style={[styles.note, { color: t.text, backgroundColor: t.cardAlt, fontFamily: FONTS.medium }]}
          />
          <View style={{ height: 14 }} />
          <Button title="Done" kind="secondary" onPress={close} />
          </>)}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingBottom: 34, gap: 4 },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, marginBottom: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 6 },
  icon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  lockedCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: 1, padding: 14 },
  lockLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  round: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  note: { borderRadius: 16, padding: 14, minHeight: 76, textAlignVertical: 'top', fontSize: 15 },
});
