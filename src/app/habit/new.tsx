import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { TEMPLATES } from '../../lib/templates';
import { cleanFrequency, frequencyLabel } from '../../lib/habits';
import { useAppState } from '../../lib/store';
import { FONTS, glass, tint, useTheme } from '../../lib/theme';
import { Backdrop, Sheen } from '../../components/Glass';
import { Chip, SectionHeader, Txt } from '../../components/ui';

export default function NewHabit() {
  const t = useTheme();
  const { habits } = useAppState();
  const [group, setGroup] = useState(0);
  const existing = new Set(habits.map((h) => h.name.toLowerCase()));
  const g = TEMPLATES[group];

  return (
    <View style={{ flex: 1 }}>
    <Backdrop calm />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, gap: 10, paddingBottom: 48 }}>
      <Pressable onPress={() => router.replace('/habit/edit')} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
        <LinearGradient colors={[t.heroFrom, t.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.custom, glass(t), { boxShadow: t.dark ? '0px 14px 36px rgba(0,0,0,0.35)' : '0px 12px 30px rgba(6,49,58,0.25)' }]}>
          <Sheen radius={26} />
          <View style={[styles.customIcon, { backgroundColor: 'rgba(245,180,10,0.18)' }]}>
            <Ionicons name="sparkles" size={26} color="#F5B40A" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontFamily: FONTS.heavy, fontSize: 18 }}>Create your own</Text>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: FONTS.regular, fontSize: 13.5 }}>Any habit, any icon, any schedule</Text>
          </View>
          <Ionicons name="arrow-forward" size={22} color="#F5B40A" />
        </LinearGradient>
      </Pressable>

      <SectionHeader title="Or start from an idea" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
        {TEMPLATES.map((tg, i) => (
          <Chip key={tg.category} label={`${tg.emoji}  ${tg.category}`} selected={i === group} onPress={() => setGroup(i)} />
        ))}
      </ScrollView>

      {g.items.map((item, i) => {
        const added = existing.has(item.name.toLowerCase());
        const color = item.color ?? t.accent;
        const details = [
          frequencyLabel(cleanFrequency(item.frequency)),
          item.kind === 'count' ? `${item.target} ${item.unit}` : null,
        ].filter(Boolean).join(' · ');
        return (
          <Pressable
            key={item.name}
            onPress={() => router.replace({ pathname: '/habit/edit', params: { template: `${group}:${i}` } })}
            style={({ pressed }) => [styles.item, glass(t), { transform: [{ scale: pressed ? 0.985 : 1 }] }]}
          >
            <Sheen radius={22} />
            <View style={[styles.icon, { backgroundColor: tint(color, t.dark ? 0.24 : 0.17, t.card) }]}>
              <Text style={{ fontSize: 24 }}>{item.emoji}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="heading">{item.name}</Txt>
              <Txt variant="caption">{details}{item.reminders?.length ? '  ·  🔔' : ''}</Txt>
            </View>
            {added ? (
              <Txt variant="caption" color={t.faint}>Added</Txt>
            ) : (
              <View style={[styles.add, { backgroundColor: tint(color, 0.2, t.card) }]}>
                <Ionicons name="add" size={20} color={color} />
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  custom: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 26 },
  customIcon: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth },
  icon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  add: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
