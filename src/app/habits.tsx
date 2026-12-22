// Every habit, in order: reorder, open, and find archived ones.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { actions, useAppState } from '../lib/store';
import { frequencyLabel, strength } from '../lib/habits';
import { today } from '../lib/dates';
import { glass, tint, useTheme } from '../lib/theme';
import { Backdrop, Sheen } from '../components/Glass';
import { Button, SectionHeader, Txt } from '../components/ui';
import type { Habit } from '../lib/types';
import { HabitIcon } from '../components/HabitIcon';

export default function AllHabits() {
  const t = useTheme();
  const { habits, settings } = useAppState();
  const sorted = [...habits].sort((a, b) => a.order - b.order);
  const active = sorted.filter((h) => !h.archived);
  const archived = sorted.filter((h) => h.archived);
  const todayKey = today();

  const row = (h: Habit, i: number, list: Habit[], canMove: boolean) => (
    <Pressable
      key={h.id}
      onPress={() => router.push(`/habit/${h.id}`)}
      style={({ pressed }) => [styles.row, glass(t), { opacity: h.archived ? 0.6 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }]}
    >
      <View style={[styles.icon, { backgroundColor: tint(h.color, t.dark ? 0.24 : 0.17, t.card) }]}>
        <HabitIcon icon={h.emoji} size={27} color={h.color} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="heading" numberOfLines={1}>{h.name}</Txt>
        <Txt variant="caption" numberOfLines={1}>{frequencyLabel(h.frequency)} · {h.category} · {strength(h, todayKey, settings.weekStart)}% strong</Txt>
      </View>
      {canMove && (
        <View style={{ gap: 2 }}>
          <Pressable disabled={i === 0} onPress={() => actions.move(h.id, -1)} hitSlop={6}>
            <Ionicons name="chevron-up" size={20} color={i === 0 ? t.empty : t.muted} />
          </Pressable>
          <Pressable disabled={i === list.length - 1} onPress={() => actions.move(h.id, 1)} hitSlop={6}>
            <Ionicons name="chevron-down" size={20} color={i === list.length - 1 ? t.empty : t.muted} />
          </Pressable>
        </View>
      )}
    </Pressable>
  );

  return (
    <View style={{ flex: 1 }}>
    <Backdrop calm />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, gap: 10, paddingBottom: 48 }}>
      {active.length === 0 && <Txt muted style={{ textAlign: 'center', marginVertical: 24 }}>No habits yet.</Txt>}
      {active.map((h, i) => row(h, i, active, true))}
      <View style={{ marginTop: 6 }}>
        <Button title="New habit" kind="secondary" icon="add" onPress={() => router.push('/habit/new')} />
      </View>
      {archived.length > 0 && (
        <>
          <SectionHeader title="Archived" count={archived.length} />
          {archived.map((h, i) => row(h, i, archived, false))}
        </>
      )}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, paddingRight: 14, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
