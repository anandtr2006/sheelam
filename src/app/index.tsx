import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppState } from '../lib/store';
import { addDays, fromKey, MONTHS, startOfWeek, today, WEEKDAY_LETTER, WEEKDAY_SHORT } from '../lib/dates';
import { daySummary, isDone, isSkipped, perfectDayStreak, showsOnDay } from '../lib/habits';
import { useTheme } from '../lib/theme';
import { askPermission, hasPermission, syncReminders } from '../lib/reminders';
import { getState } from '../lib/store';
import { HabitRow } from '../components/HabitRow';
import { DaySheet } from '../components/DaySheet';
import { ProgressRing } from '../components/ProgressRing';
import { UpdateBanner } from '../components/UpdatePrompt';
import { Button, Card, SectionTitle } from '../components/ui';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Today() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { habits, settings } = useAppState();
  const todayKey = today();
  const [day, setDay] = useState(todayKey);
  const [sheetFor, setSheetFor] = useState<string | undefined>();
  const [notifOk, setNotifOk] = useState(true);

  // If the app stays open past midnight, move along with the day.
  useEffect(() => {
    if (day > todayKey) setDay(todayKey);
  }, [day, todayKey]);

  const wantsReminders = habits.some((h) => !h.archived && (h.reminders.length > 0 || h.nudge));
  useEffect(() => {
    hasPermission().then(setNotifOk).catch(() => undefined);
  }, [habits.length]);

  const week = useMemo(() => {
    const start = startOfWeek(todayKey, settings.weekStart);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [todayKey, settings.weekStart]);

  const active = habits.filter((h) => !h.archived).sort((a, b) => a.order - b.order);
  const list = active.filter((h) => showsOnDay(h, day, settings.weekStart));
  const todo = list.filter((h) => !isDone(h, day) && !isSkipped(h, day));
  const done = list.filter((h) => isDone(h, day));
  const rest = list.filter((h) => isSkipped(h, day));
  const notToday = active.filter((h) => !list.includes(h) && day >= h.createdAt);
  const summary = daySummary(habits, day, settings.weekStart);
  const perfect = perfectDayStreak(habits, todayKey, settings.weekStart);
  const ratio = summary.total ? summary.done / summary.total : 0;
  const d = fromKey(day);

  let message = 'Nothing scheduled. Enjoy the day!';
  if (summary.total > 0) {
    if (summary.done === summary.total) message = day === todayKey ? 'All done today. Beautiful work! 🎉' : 'Every habit done that day.';
    else if (summary.done === 0) message = day === todayKey ? "Let's get the first one in." : 'Nothing logged that day yet.';
    else message = `${summary.total - summary.done} to go. Keep the momentum.`;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 120, gap: 12 }}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.muted, fontWeight: '600' }}>
              {WEEKDAY_SHORT[d.getDay()]}, {d.getDate()} {MONTHS[d.getMonth()]}
            </Text>
            <Text style={{ color: t.text, fontSize: 28, fontWeight: '800' }}>{day === todayKey ? greeting() : 'Looking back'}</Text>
          </View>
          <Pressable onPress={() => router.push('/habits')} hitSlop={8} style={[styles.iconBtn, { backgroundColor: t.card }]}>
            <Text style={{ fontSize: 18 }}>☰</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} hitSlop={8} style={[styles.iconBtn, { backgroundColor: t.card }]}>
            <Text style={{ fontSize: 18 }}>⚙️</Text>
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {week.map((k) => {
            const s = daySummary(habits, k, settings.weekStart);
            const future = k > todayKey;
            const selected = k === day;
            return (
              <Pressable key={k} disabled={future} onPress={() => setDay(k)} style={[styles.dayPill, {
                backgroundColor: selected ? t.accent : 'transparent', opacity: future ? 0.35 : 1,
              }]}>
                <Text style={{ color: selected ? '#fff' : t.muted, fontSize: 12, fontWeight: '700' }}>{WEEKDAY_LETTER[fromKey(k).getDay()]}</Text>
                <ProgressRing size={32} stroke={3} progress={s.total ? s.done / s.total : 0} color={selected ? '#fff' : t.accent} track={selected ? 'rgba(255,255,255,0.3)' : t.empty}>
                  <Text style={{ color: selected ? '#fff' : t.text, fontWeight: '700', fontSize: 13 }}>{fromKey(k).getDate()}</Text>
                </ProgressRing>
              </Pressable>
            );
          })}
        </View>

        <UpdateBanner />

        {!notifOk && wantsReminders && (
          <Pressable
            onPress={async () => {
              const ok = await askPermission();
              setNotifOk(ok);
              if (ok) syncReminders(getState());
            }}
            style={[styles.banner, { backgroundColor: t.card, borderColor: t.accent }]}
          >
            <Text style={{ color: t.text, fontWeight: '700' }}>🔔 Turn on reminders</Text>
            <Text style={{ color: t.muted }}>Sheelam only nudges you about habits you haven't done yet.</Text>
          </Pressable>
        )}

        {active.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 32 }}>
            <Text style={{ fontSize: 48 }}>🌱</Text>
            <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>Start with one small habit</Text>
            <Text style={{ color: t.muted, textAlign: 'center', marginBottom: 8 }}>
              Pick from ideas or make your own. Small and daily beats big and rare.
            </Text>
            <Button title="Add your first habit" onPress={() => router.push('/habit/new')} />
          </Card>
        ) : (
          <>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <ProgressRing size={72} stroke={7} progress={ratio} color={t.accent} track={t.empty}>
                <Text style={{ color: t.text, fontWeight: '800', fontSize: 17 }}>{summary.done}/{summary.total}</Text>
              </ProgressRing>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>{message}</Text>
                {perfect > 0 && <Text style={{ color: t.muted }}>🔥 {perfect} perfect day{perfect === 1 ? '' : 's'} in a row</Text>}
              </View>
            </Card>

            {todo.length > 0 && <SectionTitle>To do</SectionTitle>}
            {todo.map((h) => <HabitRow key={h.id} habit={h} day={day} onOpenDay={setSheetFor} />)}
            {done.length > 0 && <SectionTitle>Done</SectionTitle>}
            {done.map((h) => <HabitRow key={h.id} habit={h} day={day} onOpenDay={setSheetFor} />)}
            {rest.length > 0 && <SectionTitle>Rest day</SectionTitle>}
            {rest.map((h) => <HabitRow key={h.id} habit={h} day={day} onOpenDay={setSheetFor} />)}
            {notToday.length > 0 && (
              <Text style={{ color: t.muted, textAlign: 'center', marginTop: 8 }}>
                Not due {day === todayKey ? 'today' : 'that day'}: {notToday.map((h) => `${h.emoji} ${h.name}`).join(', ')}
              </Text>
            )}
            <Text style={{ color: t.muted, textAlign: 'center', fontSize: 12, marginTop: 4 }}>
              Tap the circle to check in · long-press for amount, rest day or a note
            </Text>
          </>
        )}
      </ScrollView>

      <Pressable
        onPress={() => router.push('/habit/new')}
        style={({ pressed }) => [styles.fab, { backgroundColor: t.accent, bottom: insets.bottom + 24, opacity: pressed ? 0.85 : 1 }]}
      >
        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '500', marginTop: -2 }}>+</Text>
      </Pressable>

      {sheetFor && <DaySheet habitId={sheetFor} day={day} onClose={() => setSheetFor(undefined)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayPill: { alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 16, width: 46 },
  banner: { borderRadius: 18, padding: 14, gap: 2, borderWidth: 1 },
  fab: {
    position: 'absolute', right: 22, width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center',
    elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
});
