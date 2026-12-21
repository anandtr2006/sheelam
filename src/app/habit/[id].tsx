import React, { useLayoutEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { actions, useAppState, useHabit } from '../../lib/store';
import {
  bestStreak, completionRate, completionsByMonth, currentStreak, frequencyLabel, strength, streakLabel, totalCompletions,
} from '../../lib/habits';
import { formatTime, today } from '../../lib/dates';
import { tint, useTheme } from '../../lib/theme';
import { Heatmap, MonthBars, MonthCalendar } from '../../components/Charts';
import { DaySheet, dayLabel } from '../../components/DaySheet';
import { ProgressRing } from '../../components/ProgressRing';
import { Button, Card, SectionTitle, Stat } from '../../components/ui';

function strengthWord(s: number): string {
  if (s >= 85) return 'Rock solid';
  if (s >= 65) return 'Strong';
  if (s >= 40) return 'Building';
  if (s >= 15) return 'Fragile';
  return 'Just starting';
}

export default function HabitDetail() {
  const t = useTheme();
  const nav = useNavigation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const habit = useHabit(id);
  const { settings } = useAppState();
  const [sheetDay, setSheetDay] = useState<string | undefined>();

  useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <Pressable onPress={() => router.push({ pathname: '/habit/edit', params: { id } })} hitSlop={10}>
          <Text style={{ color: t.accent, fontSize: 16, fontWeight: '700' }}>Edit</Text>
        </Pressable>
      ),
    });
  }, [nav, id, t.accent]);

  if (!habit) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: t.muted }}>This habit no longer exists.</Text></View>;
  }

  const todayKey = today();
  const ws = settings.weekStart;
  const cur = currentStreak(habit, todayKey, ws);
  const best = bestStreak(habit, todayKey, ws);
  const s = strength(habit, todayKey, ws);
  const rate = completionRate(habit, todayKey, ws, 30);
  const notes = Object.entries(habit.log).filter(([, e]) => e.note).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 10);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={[styles.icon, { backgroundColor: tint(habit.color, 0.22, t.bg) }]}>
          <Text style={{ fontSize: 34 }}>{habit.emoji}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontSize: 24, fontWeight: '800' }}>{habit.name}</Text>
          <Text style={{ color: t.muted }}>
            {frequencyLabel(habit.frequency)}
            {habit.kind === 'count' ? ` · ${habit.target} ${habit.unit}` : ''}
            {habit.reminders.length ? ` · 🔔 ${habit.reminders.map(formatTime).join(', ')}` : ''}
          </Text>
        </View>
      </View>
      {habit.motivation ? (
        <Text style={{ color: t.text, fontStyle: 'italic', paddingHorizontal: 4 }}>“{habit.motivation}”</Text>
      ) : null}
      {habit.archived && (
        <Card style={{ gap: 8 }}>
          <Text style={{ color: t.text }}>This habit is archived. It's hidden from Today and sends no reminders.</Text>
          <Button title="Bring it back" color={habit.color} onPress={() => actions.setArchived(habit.id, false)} />
        </Card>
      )}

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <ProgressRing size={84} stroke={8} progress={s / 100} color={habit.color} track={t.empty}>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>{s}%</Text>
        </ProgressRing>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>HABIT STRENGTH</Text>
          <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>{strengthWord(s)}</Text>
          <Text style={{ color: t.muted, fontSize: 13 }}>Grows with consistency and survives the odd missed day.</Text>
        </View>
      </Card>

      <Card style={{ flexDirection: 'row' }}>
        <Stat label="Current streak" value={streakLabel(cur)} color={cur.count > 0 ? habit.color : undefined} />
        <Stat label="Best streak" value={streakLabel(best)} />
      </Card>
      <Card style={{ flexDirection: 'row' }}>
        <Stat label="Last 30 days" value={rate === null ? '–' : `${Math.round(rate * 100)}%`} />
        <Stat label="Times done" value={String(totalCompletions(habit))} />
      </Card>

      <SectionTitle>Calendar</SectionTitle>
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
        <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>
          Tap a day to tick it · long-press for amount, rest day or a note
        </Text>
      </Card>

      <SectionTitle>Last 18 weeks</SectionTitle>
      <Card><Heatmap habit={habit} weekStart={ws} /></Card>

      <SectionTitle>Per month</SectionTitle>
      <Card><MonthBars data={completionsByMonth(habit, todayKey, 6)} color={habit.color} /></Card>

      {notes.length > 0 && (
        <>
          <SectionTitle>Notes</SectionTitle>
          <Card style={{ gap: 12 }}>
            {notes.map(([k, e]) => (
              <Pressable key={k} onPress={() => setSheetDay(k)}>
                <Text style={{ color: t.muted, fontSize: 12, fontWeight: '700' }}>{dayLabel(k)}</Text>
                <Text style={{ color: t.text }}>{e.note}</Text>
              </Pressable>
            ))}
          </Card>
        </>
      )}

      {sheetDay && <DaySheet habitId={habit.id} day={sheetDay} onClose={() => setSheetDay(undefined)} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  icon: { width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
