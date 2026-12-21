// Every habit, in order: reorder, open, and find archived ones.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { actions, useAppState } from '../lib/store';
import { frequencyLabel, strength } from '../lib/habits';
import { today } from '../lib/dates';
import { tint, useTheme } from '../lib/theme';
import { Button, SectionTitle } from '../components/ui';
import type { Habit } from '../lib/types';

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
      style={({ pressed }) => [styles.row, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.8 : h.archived ? 0.6 : 1 }]}
    >
      <View style={[styles.icon, { backgroundColor: tint(h.color, 0.2, t.card) }]}>
        <Text style={{ fontSize: 20 }}>{h.emoji}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontWeight: '700', fontSize: 16 }}>{h.name}</Text>
        <Text style={{ color: t.muted, fontSize: 13 }}>{frequencyLabel(h.frequency)} · {h.category} · strength {strength(h, todayKey, settings.weekStart)}%</Text>
      </View>
      {canMove && (
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <Pressable disabled={i === 0} onPress={() => actions.move(h.id, -1)} hitSlop={6} style={styles.move}>
            <Text style={{ color: i === 0 ? t.border : t.muted, fontSize: 18 }}>▲</Text>
          </Pressable>
          <Pressable disabled={i === list.length - 1} onPress={() => actions.move(h.id, 1)} hitSlop={6} style={styles.move}>
            <Text style={{ color: i === list.length - 1 ? t.border : t.muted, fontSize: 18 }}>▼</Text>
          </Pressable>
        </View>
      )}
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 48 }}>
      {active.length === 0 && <Text style={{ color: t.muted, textAlign: 'center', marginVertical: 24 }}>No habits yet.</Text>}
      {active.map((h, i) => row(h, i, active, true))}
      <Button title="+ New habit" kind="ghost" onPress={() => router.push('/habit/new')} />
      {archived.length > 0 && (
        <>
          <SectionTitle>Archived</SectionTitle>
          {archived.map((h, i) => row(h, i, archived, false))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  move: { padding: 6 },
});
