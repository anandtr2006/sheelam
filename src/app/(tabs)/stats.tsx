// Progress across all habits.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../../lib/store';
import { addDays, fromKey, lastNDays, startOfWeek, today, WEEKDAY_SHORT } from '../../lib/dates';
import { bestStreak, currentStreak, daySummary, perfectDayStreak, strength, totalCompletions, entryDone } from '../../lib/habits';
import { FONTS, glass, tint, useTheme } from '../../lib/theme';
import { Sheen, useTabBarSpace } from '../../components/Glass';
import { Heatmap } from '../../components/Charts';
import { Card, SectionHeader, StatTile, Txt } from '../../components/ui';
import { HabitIcon } from '../../components/HabitIcon';
import { iconText } from '../../lib/icons';

export default function Stats() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useTabBarSpace();
  const { habits, settings } = useAppState();
  const ws = settings.weekStart;
  const todayKey = today();
  const active = habits.filter((h) => !h.archived);

  const ratioFor = (keys: string[]) => {
    let due = 0;
    let done = 0;
    for (const k of keys) {
      const s = daySummary(active, k, ws);
      due += s.total;
      done += s.done;
    }
    return due ? done / due : null;
  };
  const weekStart = startOfWeek(todayKey, ws);
  const thisWeek = lastNDays(todayKey, (fromKey(todayKey).getDay() - ws + 7) % 7 + 1);
  const lastWeek = lastNDays(addDays(weekStart, -1), 7);
  const thisRate = ratioFor(thisWeek);
  const lastRate = ratioFor(lastWeek);
  const delta = thisRate !== null && lastRate !== null ? Math.round((thisRate - lastRate) * 100) : null;

  const days = lastNDays(todayKey, 7).map((k) => {
    const s = daySummary(active, k, ws);
    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    return { label: k === todayKey ? 'Today' : WEEKDAY_SHORT[fromKey(k).getDay()].slice(0, 2), value: pct, display: `${pct}%` };
  });

  const monthPrefix = todayKey.slice(0, 7);
  const monthCheckins = active.reduce((n, h) => n + Object.entries(h.log).filter(([k, e]) => k.startsWith(monthPrefix) && entryDone(h, e, k)).length, 0);
  const perfect = perfectDayStreak(active, todayKey, ws);
  const best = active
    .map((h) => ({ h, s: bestStreak(h, todayKey, ws) }))
    .sort((a, b) => b.s.count - a.s.count)[0];
  const ranked = active
    .map((h) => ({ h, strength: strength(h, todayKey, ws), streak: currentStreak(h, todayKey, ws) }))
    .sort((a, b) => b.strength - a.strength);
  const total = active.reduce((n, h) => n + totalCompletions(h), 0);

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 14, paddingBottom: barSpace + 24, gap: 12 }} showsVerticalScrollIndicator={false}>
      <Txt variant="display">Progress</Txt>

      {active.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 36 }}>
          <Text style={{ fontSize: 44 }}>📈</Text>
          <Txt variant="heading">Your progress will grow here</Txt>
          <Txt muted style={{ textAlign: 'center' }}>Add a habit and check in for a few days.</Txt>
        </Card>
      ) : (
        <>
          <LinearGradient colors={[t.heroFrom, t.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, glass(t), { boxShadow: t.dark ? '0px 14px 36px rgba(0,0,0,0.35)' : '0px 12px 30px rgba(6,49,58,0.25)' }]}>
            <Sheen radius={28} />
            <Text style={styles.heroLabel}>THIS WEEK</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
              <Text style={styles.heroValue}>{thisRate === null ? '–' : `${Math.round(thisRate * 100)}%`}</Text>
              {delta !== null && (
                <View style={[styles.delta, { backgroundColor: delta >= 0 ? 'rgba(110,219,126,0.18)' : 'rgba(255,122,122,0.18)' }]}>
                  <Ionicons name={delta >= 0 ? 'trending-up' : 'trending-down'} size={14} color={delta >= 0 ? '#6EDB7E' : '#FF7A7A'} />
                  <Text style={{ color: delta >= 0 ? '#6EDB7E' : '#FF7A7A', fontFamily: FONTS.bold, fontSize: 12.5 }}>
                    {delta >= 0 ? '+' : ''}{delta}% vs last week
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.heroSub}>of scheduled habits completed</Text>
            <View style={{ marginTop: 16 }}>
              <HeroBars data={days} />
            </View>
          </LinearGradient>

          <View style={styles.grid}>
            <StatTile icon="flame" color="#FF8A4C" value={String(perfect)} label="Perfect days in a row" />
            <StatTile icon="checkmark-done" color={t.leaf} value={String(monthCheckins)} label="Check-ins this month" />
          </View>
          <View style={styles.grid}>
            <StatTile icon="trophy" color={t.accent} value={best ? `${best.s.count}${best.s.unit === 'week' ? 'w' : 'd'}` : '–'} label="Best streak" sub={best ? `${iconText(best.h.emoji)} ${best.h.name}`.trim() : undefined} />
            <StatTile icon="ribbon" color="#A78BFA" value={String(total)} label="Check-ins all time" />
          </View>

          <SectionHeader title="Consistency" />
          <Card>
            <Heatmap
              weekStart={ws}
              weeks={17}
              color={t.leaf}
              value={(k) => {
                const s = daySummary(active, k, ws);
                return s.total ? s.done / s.total : null;
              }}
            />
          </Card>

          <SectionHeader title="Habit strength" />
          <Card style={{ gap: 16 }}>
            {ranked.map(({ h, strength: s, streak }) => (
              <Pressable key={h.id} onPress={() => router.push(`/habit/${h.id}`)} style={styles.rankRow}>
                <View style={[styles.rankIcon, { backgroundColor: tint(h.color, t.dark ? 0.24 : 0.17, t.card) }]}>
                  <HabitIcon icon={h.emoji} size={19} color={h.color} />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Txt variant="bodyBold" numberOfLines={1} style={{ flex: 1 }}>{h.name}</Txt>
                    {streak.count > 0 && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginRight: 10 }}>
                        <Ionicons name="flame" size={12} color="#FF8A4C" />
                        <Text style={{ color: '#FF8A4C', fontFamily: FONTS.bold, fontSize: 12 }}>{streak.count}</Text>
                      </View>
                    )}
                    <Txt variant="bodyBold" color={h.color}>{s}%</Txt>
                  </View>
                  <View style={[styles.track, { backgroundColor: tint(h.color, 0.16, t.card) }]}>
                    <View style={{ width: `${Math.max(2, s)}%`, height: '100%', borderRadius: 4, backgroundColor: h.color }} />
                  </View>
                </View>
              </Pressable>
            ))}
          </Card>
        </>
      )}
    </ScrollView>
  );
}

/** Bars drawn for the dark hero card. */
function HeroBars({ data }: { data: { label: string; value: number; display: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 96 }}>
      {data.map((d, i) => {
        const last = i === data.length - 1;
        return (
          <View key={`${d.label}${i}`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
            <View style={{
              width: '60%', height: `${Math.max(6, d.value * 0.75)}%`, borderRadius: 7,
              backgroundColor: last ? '#F5B40A' : d.value === 100 ? '#6EDB7E' : 'rgba(255,255,255,0.28)',
            }} />
            <Text style={{ color: last ? '#fff' : 'rgba(255,255,255,0.6)', fontFamily: FONTS.bold, fontSize: 11, marginTop: 6 }}>{d.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 28, padding: 20 },
  heroLabel: { color: 'rgba(255,255,255,0.6)', fontFamily: FONTS.bold, fontSize: 11.5, letterSpacing: 1.1 },
  heroValue: { color: '#fff', fontFamily: FONTS.heavy, fontSize: 44, lineHeight: 50, letterSpacing: -1 },
  heroSub: { color: 'rgba(255,255,255,0.7)', fontFamily: FONTS.regular, fontSize: 13.5 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, marginBottom: 9 },
  grid: { flexDirection: 'row', gap: 12 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rankIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
});
