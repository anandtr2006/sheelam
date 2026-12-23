import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getState, useAppState } from '../../lib/store';
import { addDays, fromKey, MONTHS, startOfWeek, WEEKDAY_SHORT } from '../../lib/dates';
import { daySummary, isDone, isSkipped, perfectDayStreak, showsOnDay } from '../../lib/habits';
import { FONTS, glass, tint, useTheme } from '../../lib/theme';
import { Sheen, useTabBarSpace } from '../../components/Glass';
import { useToday } from '../../lib/useToday';
import { askPermission, hasPermission, syncReminders } from '../../lib/reminders';
import { HabitRow } from '../../components/HabitRow';
import { DaySheet } from '../../components/DaySheet';
import { ProgressRing } from '../../components/ProgressRing';
import { UpdateBanner } from '../../components/UpdatePrompt';
import { Button, IconButton, SectionHeader, Txt } from '../../components/ui';
import { HabitIcon } from '../../components/HabitIcon';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const QUOTES = [
  'Small steps, every single day.',
  'You don’t rise to your goals, you fall to your habits.',
  'Consistency beats intensity.',
  'Show up. That’s most of it.',
  'Every check-in is a vote for who you want to be.',
];

export default function Today() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useTabBarSpace();
  const { habits, settings } = useAppState();
  const todayKey = useToday();
  const [day, setDay] = useState(todayKey);
  const shownToday = useRef(todayKey);
  const [sheetFor, setSheetFor] = useState<string | undefined>();
  const [notifOk, setNotifOk] = useState(true);

  useEffect(() => {
    // At midnight, move from the day that just closed to the new day.
    if (day > todayKey || day === shownToday.current) setDay(todayKey);
    shownToday.current = todayKey;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey]);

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
  const isToday = day === todayKey;
  const allDone = summary.total > 0 && summary.done === summary.total;

  let headline = 'A free day';
  let sub = 'Nothing is scheduled. Enjoy it.';
  if (summary.total > 0) {
    headline = allDone ? (isToday ? 'Perfect day!' : 'Perfect day') : `${summary.done} of ${summary.total} done`;
    sub = allDone
      ? 'Every habit checked off. Beautiful work.'
      : summary.done === 0
        ? (isToday ? 'Start with the easiest one.' : 'Nothing logged that day.')
        : isToday ? `${summary.total - summary.done} to go. Keep the momentum.` : `${summary.total - summary.done} missed. Today is a fresh start.`;
  }
  const quote = QUOTES[d.getDate() % QUOTES.length];
  const name = settings.name?.trim();

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 14, paddingBottom: barSpace + 90, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Txt variant="label" color={t.accent}>
              {isToday ? 'Today' : WEEKDAY_SHORT[d.getDay()]} · {d.getDate()} {MONTHS[d.getMonth()]}
            </Txt>
            <Txt variant="display" numberOfLines={2} style={{ fontSize: 28, lineHeight: 38 }}>
              {isToday ? `${greeting()}${name ? `,\n${name}` : ''}` : 'Looking back'}
            </Txt>
          </View>
          <IconButton icon="list" onPress={() => router.push('/habits')} />
        </View>

        <View style={[styles.weekCard, glass(t)]}>
          <Sheen radius={24} />
          {week.map((k) => {
            const s = daySummary(habits, k, settings.weekStart);
            const future = k > todayKey;
            const selected = k === day;
            const full = s.total > 0 && s.done === s.total;
            return (
              <Pressable key={k} disabled={future} onPress={() => setDay(k)} style={[styles.dayCol, { opacity: future ? 0.35 : 1 }]}>
                <Text style={[styles.dow, { color: selected ? t.accent : t.muted }]}>{WEEKDAY_SHORT[fromKey(k).getDay()].slice(0, 2)}</Text>
                <ProgressRing size={38} stroke={3} progress={s.total ? s.done / s.total : 0} color={full ? t.leaf : t.accent} track={t.empty}>
                  <View style={[styles.dayDot, selected && { backgroundColor: t.accent, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' }]}>
                    <Text maxFontSizeMultiplier={1.15} style={{ color: selected ? t.onAccent : t.text, fontFamily: FONTS.bold, fontSize: 13.5 }}>{fromKey(k).getDate()}</Text>
                  </View>
                </ProgressRing>
                <View style={[styles.todayMark, { backgroundColor: k === todayKey ? t.accent : 'transparent' }]} />
              </Pressable>
            );
          })}
        </View>

        <UpdateBanner />

        {!isToday && (
          <Pressable onPress={() => setDay(todayKey)} style={[styles.notice, glass(t), { boxShadow: 'none' }]}>
            <Ionicons name="lock-closed" size={20} color={t.muted} />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyBold">This day is locked</Txt>
              <Txt variant="caption">Days close at midnight. You can look back, but only today can be changed.</Txt>
            </View>
            <Txt variant="caption" color={t.accent} style={{ fontFamily: FONTS.bold }}>Today</Txt>
          </Pressable>
        )}

        {!notifOk && wantsReminders && (
          <Pressable
            onPress={async () => {
              const ok = await askPermission();
              setNotifOk(ok);
              if (ok) syncReminders(getState());
            }}
            style={[styles.notice, glass(t), { backgroundColor: tint(t.accent, 0.14, t.card) + '99', borderColor: tint(t.accent, 0.4, t.card) }]}
          >
            <Ionicons name="notifications" size={22} color={t.accent} />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyBold">Turn on reminders</Txt>
              <Txt variant="caption">Sheelam only nudges you about habits you haven’t done yet.</Txt>
            </View>
            <Ionicons name="chevron-forward" size={18} color={t.muted} />
          </Pressable>
        )}

        {active.length === 0 ? (
          <View style={[styles.empty, glass(t)]}>
            <Sheen radius={28} />
            <View style={[styles.emptyIcon, { backgroundColor: tint(t.leaf, 0.18, t.card) }]}>
              <Text style={{ fontSize: 46 }}>🌱</Text>
            </View>
            <Txt variant="title" style={{ textAlign: 'center' }}>Plant your first habit</Txt>
            <Txt muted style={{ textAlign: 'center', marginBottom: 8 }}>
              Start small. Two minutes a day, every day, beats an hour once a week.
            </Txt>
            <Button title="Add a habit" icon="add" onPress={() => router.push('/habit/new')} />
          </View>
        ) : (
          <>
            <LinearGradient colors={[t.heroFrom, t.heroTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, glass(t), { boxShadow: t.dark ? '0px 14px 36px rgba(0,0,0,0.35)' : '0px 12px 30px rgba(6,49,58,0.25)' }]}>
              <Sheen radius={28} />
              <ProgressRing size={92} stroke={9} progress={ratio} color={allDone ? '#6EDB7E' : '#F5B40A'} track="rgba(255,255,255,0.12)">
                {allDone ? (
                  <Text style={{ fontSize: 36 }}>🎉</Text>
                ) : (
                  <Text style={{ color: '#fff', fontFamily: FONTS.heavy, fontSize: 22 }}>{Math.round(ratio * 100)}%</Text>
                )}
              </ProgressRing>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: '#fff', fontFamily: FONTS.heavy, fontSize: 22, letterSpacing: -0.3 }}>{headline}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: FONTS.regular, fontSize: 14, lineHeight: 19 }}>{sub}</Text>
                {perfect > 0 ? (
                  <View style={styles.heroChip}>
                    <Ionicons name="flame" size={14} color="#FFB36B" />
                    <Text style={{ color: '#fff', fontFamily: FONTS.bold, fontSize: 12.5 }}>
                      {perfect} perfect day{perfect === 1 ? '' : 's'} in a row
                    </Text>
                  </View>
                ) : (
                  <Text style={{ color: 'rgba(255,255,255,0.55)', fontFamily: FONTS.regular, fontStyle: 'italic', fontSize: 12.5, marginTop: 4 }}>{quote}</Text>
                )}
              </View>
            </LinearGradient>

            {todo.length > 0 && <SectionHeader title="To do" count={todo.length} />}
            {todo.map((h) => <HabitRow key={h.id} habit={h} day={day} onOpenDay={setSheetFor} />)}
            {done.length > 0 && <SectionHeader title="Completed" count={done.length} />}
            {done.map((h) => <HabitRow key={h.id} habit={h} day={day} onOpenDay={setSheetFor} />)}
            {rest.length > 0 && <SectionHeader title="Resting" count={rest.length} />}
            {rest.map((h) => <HabitRow key={h.id} habit={h} day={day} onOpenDay={setSheetFor} />)}
            {notToday.length > 0 && (
              <>
                <SectionHeader title={isToday ? 'Not today' : 'Not due'} count={notToday.length} />
                <View style={styles.notTodayWrap}>
                  {notToday.map((h) => (
                    <Pressable key={h.id} onPress={() => router.push(`/habit/${h.id}`)} style={[styles.notTodayChip, glass(t), { boxShadow: 'none' }]}>
                      <HabitIcon icon={h.emoji} size={15} color={h.color} />
                      <Txt variant="caption" style={{ fontFamily: FONTS.medium }}>{h.name}</Txt>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
            <Txt variant="caption" color={t.faint} style={{ textAlign: 'center', marginTop: 10 }}>
              {isToday ? 'Tap the circle to check in · hold a habit for amount, rest day or a note' : 'Past days are read-only'}
            </Txt>
          </>
        )}
      </ScrollView>

      <Pressable
        onPress={() => router.push('/habit/new')}
        style={({ pressed }) => [styles.fab, {
          bottom: barSpace + 14,
          backgroundColor: t.accent,
          boxShadow: `0px 10px 26px ${t.accent}66`,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        }]}
      >
        <Sheen radius={31} strength={0.9} />
        <Ionicons name="add" size={32} color={t.onAccent} />
      </Pressable>

      {sheetFor && <DaySheet habitId={sheetFor} day={day} onClose={() => setSheetFor(undefined)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 2 },
  weekCard: { flexDirection: 'row', justifyContent: 'space-between', borderRadius: 24, paddingVertical: 12, paddingHorizontal: 8 },
  dayCol: { alignItems: 'center', gap: 6, flex: 1 },
  dow: { fontFamily: FONTS.bold, fontSize: 11.5, letterSpacing: 0.3 },
  // One border colour only: Android drops the rounding when the sides differ.
  dayDot: { width: 30, height: 30, borderRadius: 15, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  todayMark: { width: 5, height: 5, borderRadius: 3 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 14, borderWidth: 1 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 18, borderRadius: 28, padding: 20 },
  heroChip: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderTopColor: 'rgba(255,255,255,0.35)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, marginTop: 6 },
  empty: { alignItems: 'center', gap: 10, borderRadius: 28, padding: 28, marginTop: 8 },
  emptyIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  notTodayWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  notTodayChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  fab: { position: 'absolute', right: 22, width: 62, height: 62, borderRadius: 31, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', borderTopColor: 'rgba(255,255,255,0.75)', alignItems: 'center', justifyContent: 'center' },
});
