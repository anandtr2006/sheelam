import React, { useLayoutEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { actions, useAppState, useHabit } from '../../lib/store';
import {
  bestStreak, completionRate, completionsByMonth, currentStreak, frequencyLabel, strength, streakLabel, totalCompletions,
  isTimeUnit, stepLabel, stepOf, targetOn, growthLabel, nextGrowth,
} from '../../lib/habits';
import { formatTime, today } from '../../lib/dates';
import { FONTS, shadow, tint, useTheme } from '../../lib/theme';
import { Backdrop } from '../../components/Glass';
import { Bars, Heatmap, MonthCalendar, habitHeatValue, monthLabel } from '../../components/Charts';
import { DaySheet, dayLabel } from '../../components/DaySheet';
import { ProgressRing } from '../../components/ProgressRing';
import { Button, Card, IconButton, SectionHeader, StatTile, Txt } from '../../components/ui';
import { HabitIcon } from '../../components/HabitIcon';

function strengthWord(s: number): string {
  if (s >= 85) return 'Rock solid';
  if (s >= 65) return 'Strong';
  if (s >= 40) return 'Building';
  if (s >= 15) return 'Taking root';
  return 'Just planted';
}

export default function HabitDetail() {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const habit = useHabit(id);
  const { settings } = useAppState();
  const [sheetDay, setSheetDay] = useState<string | undefined>();

  useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => <IconButton icon="create-outline" size={40} flat onPress={() => router.push({ pathname: '/habit/edit', params: { id } })} />,
    });
  }, [nav, id, t]);

  if (!habit) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Txt muted>This habit no longer exists.</Txt></View>;
  }

  const todayKey = today();
  const ws = settings.weekStart;
  const cur = currentStreak(habit, todayKey, ws);
  const best = bestStreak(habit, todayKey, ws);
  const s = strength(habit, todayKey, ws);
  const rate = completionRate(habit, todayKey, ws, 30);
  const notes = Object.entries(habit.log).filter(([, e]) => e.note).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 10);
  const months = completionsByMonth(habit, todayKey, 6).map((m) => ({ label: monthLabel(m.month), value: m.count }));
  const chips = [
    { icon: 'repeat' as const, text: frequencyLabel(habit.frequency) },
    ...(habit.kind === 'count' ? [{ icon: 'flag' as const, text: `${targetOn(habit, todayKey)} ${habit.unit} a day` }] : []),
    ...(habit.kind === 'count' && habit.growth ? [{ icon: 'trending-up' as const, text: growthLabel(habit.growth, habit.unit) }] : []),
    ...(habit.kind === 'count' && stepOf(habit) < habit.target && (stepOf(habit) > 1 || isTimeUnit(habit.unit))
      ? [{ icon: 'apps' as const, text: stepLabel(habit.target, stepOf(habit), habit.unit) }] : []),
    ...(() => {
      const n = habit.kind === 'count' ? nextGrowth(habit, todayKey) : null;
      return n ? [{ icon: 'arrow-up-circle' as const, text: `${n.target} from ${dayLabel(n.day)}` }] : [];
    })(),
    ...habit.reminders.map((r) => ({ icon: 'notifications' as const, text: formatTime(r) })),
  ];

  return (
    <View style={{ flex: 1 }}>
    <Backdrop />
    <ScrollView contentContainerStyle={{ paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
      <LinearGradient
        colors={[habit.color + (t.dark ? '40' : '38'), habit.color + '00']}
        style={{ paddingTop: insets.top + 64, paddingHorizontal: 18, paddingBottom: 8, alignItems: 'center', gap: 10 }}
      >
        <View style={[styles.bigIcon, shadow(t, 2), { backgroundColor: tint(habit.color, t.dark ? 0.3 : 0.2, t.card) }]}>
          <HabitIcon icon={habit.emoji} size={56} color={habit.color} />
        </View>
        <Txt variant="title" style={{ textAlign: 'center', fontSize: 26, lineHeight: 32 }}>{habit.name}</Txt>
        <View style={styles.chips}>
          {chips.map((c) => (
            <View key={c.text} style={[styles.chip, { backgroundColor: t.dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.7)' }]}>
              <Ionicons name={c.icon} size={13} color={habit.color} />
              <Text style={{ color: t.text, fontFamily: FONTS.medium, fontSize: 12.5 }}>{c.text}</Text>
            </View>
          ))}
        </View>
        {habit.motivation ? (
          <Txt muted style={{ textAlign: 'center', fontStyle: 'italic', paddingHorizontal: 16 }}>“{habit.motivation}”</Txt>
        ) : null}
      </LinearGradient>

      <View style={{ paddingHorizontal: 18, gap: 12 }}>
        {habit.archived && (
          <Card style={{ gap: 10 }}>
            <Txt>This habit is archived. It’s hidden from Today and sends no reminders.</Txt>
            <Button title="Bring it back" kind="secondary" color={habit.color} icon="refresh" onPress={() => actions.setArchived(habit.id, false)} />
          </Card>
        )}

        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <ProgressRing size={88} stroke={9} progress={s / 100} color={habit.color} track={tint(habit.color, 0.18, t.card)}>
            <Text style={{ color: t.text, fontFamily: FONTS.heavy, fontSize: 21 }}>{s}%</Text>
          </ProgressRing>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="label">Habit strength</Txt>
            <Txt variant="title">{strengthWord(s)}</Txt>
            <Txt variant="caption">Grows with consistency and forgives the odd missed day.</Txt>
          </View>
        </Card>

        <View style={styles.grid}>
          <StatTile icon="flame" color="#FF8A4C" value={streakLabel(cur)} label="Current streak" />
          <StatTile icon="trophy" color={t.accent} value={streakLabel(best)} label="Best streak" />
        </View>
        <View style={styles.grid}>
          <StatTile icon="pie-chart" color="#38BDF8" value={rate === null ? '–' : `${Math.round(rate * 100)}%`} label="Last 30 days" />
          <StatTile icon="checkmark-done" color={t.leaf} value={String(totalCompletions(habit))} label="Times done" />
        </View>

        <SectionHeader title="Calendar" />
        <Card>
          <MonthCalendar
            habit={habit}
            weekStart={ws}
            onTap={(k) => {
              if (habit.kind === 'count') return setSheetDay(k);
              actions.toggle(habit.id, k);
              Haptics.selectionAsync();
            }}
            onLongPress={setSheetDay}
          />
          <Txt variant="caption" color={t.faint} style={{ textAlign: 'center', marginTop: 10 }}>
            Tap a day to tick it · hold for amount, rest day or a note
          </Txt>
        </Card>

        <SectionHeader title="Last 17 weeks" />
        <Card><Heatmap value={habitHeatValue(habit)} color={habit.color} weekStart={ws} weeks={17} /></Card>

        <SectionHeader title="Per month" />
        <Card><Bars data={months} color={habit.color} highlightLast /></Card>

        {notes.length > 0 && (
          <>
            <SectionHeader title="Notes" count={notes.length} />
            <Card style={{ gap: 14 }}>
              {notes.map(([k, e]) => (
                <Pressable key={k} onPress={() => setSheetDay(k)} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ width: 3, borderRadius: 2, backgroundColor: habit.color }} />
                  <View style={{ flex: 1 }}>
                    <Txt variant="label">{dayLabel(k)}</Txt>
                    <Txt>{e.note}</Txt>
                  </View>
                </Pressable>
              ))}
            </Card>
          </>
        )}
      </View>

      {sheetDay && <DaySheet habitId={habit.id} day={sheetDay} onClose={() => setSheetDay(undefined)} />}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bigIcon: { width: 96, height: 96, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  grid: { flexDirection: 'row', gap: 12 },
});
