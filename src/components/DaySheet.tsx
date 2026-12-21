// Bottom sheet for one habit on one day: amount, done, rest day and a note.
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { DayKey } from '../lib/types';
import { actions, useHabit } from '../lib/store';
import { fromKey, today, WEEKDAY_SHORT, MONTHS } from '../lib/dates';
import { goal, isDone, isSkipped } from '../lib/habits';
import { useTheme } from '../lib/theme';
import { Button, Chip, ToggleRow } from './ui';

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

  const close = () => {
    if ((note.trim() || undefined) !== (habit.log[day]?.note || undefined)) actions.setNote(habit.id, day, note);
    onClose();
  };
  const set = (v: number) => {
    const n = Math.max(0, v);
    actions.setValue(habit.id, day, n);
    setText(String(n));
    if (n >= goal(habit) && value < goal(habit)) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.selectionAsync();
  };
  const steps = habit.target <= 20 ? [1, 2, 5] : [Math.round(habit.target / 10), Math.round(habit.target / 4), Math.round(habit.target / 2)];

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { backgroundColor: t.card, borderColor: t.border }]}>
          <View style={[styles.handle, { backgroundColor: t.border }]} />
          <Text style={{ color: t.muted, fontWeight: '600' }}>{dayLabel(day)}</Text>
          <Text style={{ color: t.text, fontSize: 22, fontWeight: '800', marginBottom: 12 }}>
            {habit.emoji} {habit.name}
          </Text>

          {habit.kind === 'count' ? (
            <View style={{ gap: 12 }}>
              <View style={styles.stepper}>
                <Pressable onPress={() => set(value - 1)} style={[styles.round, { backgroundColor: t.cardAlt }]}>
                  <Text style={[styles.roundText, { color: t.text }]}>−</Text>
                </Pressable>
                <View style={{ alignItems: 'center', flex: 1 }}>
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    onEndEditing={() => set(Number(text.replace(',', '.')) || 0)}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    style={{ color: habit.color, fontSize: 40, fontWeight: '800', textAlign: 'center', minWidth: 120 }}
                  />
                  <Text style={{ color: t.muted }}>of {habit.target} {habit.unit}</Text>
                </View>
                <Pressable onPress={() => set(value + 1)} style={[styles.round, { backgroundColor: habit.color }]}>
                  <Text style={[styles.roundText, { color: '#fff' }]}>+</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {[...new Set(steps)].filter((s) => s > 0).map((s) => (
                  <Chip key={s} label={`+${s}`} selected={false} onPress={() => set(value + s)} />
                ))}
                <Chip label="Fill" selected={done} color={habit.color} onPress={() => set(habit.target)} />
              </View>
            </View>
          ) : (
            <Button
              title={done ? '✓ Done' : 'Mark as done'}
              color={habit.color}
              kind={done ? 'primary' : 'ghost'}
              onPress={() => {
                actions.toggle(habit.id, day);
                if (!done) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
            />
          )}

          <ToggleRow
            title="Rest day"
            subtitle="Skip today without breaking your streak"
            value={skipped}
            onChange={(v) => actions.setSkipped(habit.id, day, v)}
          />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note (how did it go?)"
            placeholderTextColor={t.muted}
            multiline
            style={[styles.note, { color: t.text, backgroundColor: t.cardAlt, borderColor: t.border }]}
          />
          <View style={{ height: 12 }} />
          <Button title="Close" kind="ghost" onPress={close} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 32, borderWidth: StyleSheet.hairlineWidth, gap: 4 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  round: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  roundText: { fontSize: 28, fontWeight: '700', marginTop: -2 },
  note: { borderRadius: 12, borderWidth: 1, padding: 12, minHeight: 70, textAlignVertical: 'top', fontSize: 15 },
});
