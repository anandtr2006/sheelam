import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { TEMPLATES } from '../../lib/templates';
import { frequencyLabel, cleanFrequency } from '../../lib/habits';
import { useAppState } from '../../lib/store';
import { tint, useTheme } from '../../lib/theme';
import { Chip, SectionTitle } from '../../components/ui';

export default function NewHabit() {
  const t = useTheme();
  const { habits } = useAppState();
  const [group, setGroup] = useState(0);
  const existing = new Set(habits.map((h) => h.name.toLowerCase()));
  const g = TEMPLATES[group];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
      <Pressable
        onPress={() => router.replace('/habit/edit')}
        style={({ pressed }) => [styles.custom, { backgroundColor: t.accent, opacity: pressed ? 0.85 : 1 }]}
      >
        <Text style={{ fontSize: 30 }}>✏️</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>Create your own</Text>
          <Text style={{ color: '#fff', opacity: 0.85 }}>Any habit, any schedule, any goal</Text>
        </View>
        <Text style={{ color: '#fff', fontSize: 24 }}>›</Text>
      </Pressable>

      <SectionTitle>Or start from an idea</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {TEMPLATES.map((tg, i) => (
          <Chip key={tg.category} label={`${tg.emoji} ${tg.category}`} selected={i === group} onPress={() => setGroup(i)} />
        ))}
      </ScrollView>

      {g.items.map((item, i) => {
        const added = existing.has(item.name.toLowerCase());
        const color = item.color ?? t.accent;
        const details = [
          frequencyLabel(cleanFrequency(item.frequency)),
          item.kind === 'count' ? `${item.target} ${item.unit}` : null,
          item.reminders?.length ? `🔔 ${item.reminders.length}` : null,
        ].filter(Boolean).join(' · ');
        return (
          <Pressable
            key={item.name}
            onPress={() => router.replace({ pathname: '/habit/edit', params: { template: `${group}:${i}` } })}
            style={({ pressed }) => [styles.item, { backgroundColor: t.card, borderColor: t.border, opacity: pressed ? 0.8 : 1 }]}
          >
            <View style={[styles.icon, { backgroundColor: tint(color, 0.2, t.card) }]}>
              <Text style={{ fontSize: 22 }}>{item.emoji}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{item.name}</Text>
              <Text style={{ color: t.muted, fontSize: 13 }}>{details}</Text>
            </View>
            <Text style={{ color: added ? t.muted : color, fontWeight: '700' }}>{added ? 'Added' : 'Add'}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  custom: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 22 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
