// Create or edit a habit. Opened with ?id= to edit, ?template=g:i to start from an idea.
import React, { useLayoutEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import type { Frequency, HabitKind } from '../../lib/types';
import { actions, useHabit } from '../../lib/store';
import { CATEGORIES, EMOJIS, TEMPLATES } from '../../lib/templates';
import { HABIT_COLORS, tint, useTheme } from '../../lib/theme';
import { formatTime, WEEKDAY_SHORT } from '../../lib/dates';
import { askPermission } from '../../lib/reminders';
import { Button, Card, Chip, Field, SectionTitle, ToggleRow } from '../../components/ui';

type FreqType = Frequency['type'];

function Stepper({ value, min, max, onChange, suffix }: { value: number; min: number; max: number; onChange: (n: number) => void; suffix: string }) {
  const t = useTheme();
  return (
    <View style={styles.stepper}>
      <Pressable onPress={() => onChange(Math.max(min, value - 1))} style={[styles.stepBtn, { backgroundColor: t.cardAlt }]}>
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>−</Text>
      </Pressable>
      <Text style={{ color: t.text, fontSize: 17, fontWeight: '700', minWidth: 120, textAlign: 'center' }}>{value} {suffix}</Text>
      <Pressable onPress={() => onChange(Math.min(max, value + 1))} style={[styles.stepBtn, { backgroundColor: t.cardAlt }]}>
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '700' }}>+</Text>
      </Pressable>
    </View>
  );
}

export default function EditHabit() {
  const t = useTheme();
  const nav = useNavigation();
  const params = useLocalSearchParams<{ id?: string; template?: string }>();
  const existing = useHabit(params.id);
  const template = (() => {
    if (!params.template) return undefined;
    const [g, i] = params.template.split(':').map(Number);
    return TEMPLATES[g]?.items[i] && { ...TEMPLATES[g].items[i], category: TEMPLATES[g].category };
  })();
  const src = existing ?? template;

  const [name, setName] = useState(src?.name ?? '');
  const [emoji, setEmoji] = useState(src?.emoji ?? '✨');
  const [color, setColor] = useState(src?.color ?? HABIT_COLORS[0]);
  const [category, setCategory] = useState(src?.category ?? 'Other');
  const [motivation, setMotivation] = useState(src?.motivation ?? '');
  const [kind, setKind] = useState<HabitKind>(src?.kind ?? 'check');
  const [target, setTarget] = useState(String(src?.kind === 'count' ? src.target : 10));
  const [unit, setUnit] = useState(src?.unit || 'min');
  const f0 = src?.frequency ?? { type: 'daily' as const };
  const [freq, setFreq] = useState<FreqType>(f0.type);
  const [days, setDays] = useState<number[]>(f0.type === 'weekdays' ? f0.days : [1, 2, 3, 4, 5]);
  const [times, setTimes] = useState(f0.type === 'perWeek' ? f0.times : 3);
  const [every, setEvery] = useState(f0.type === 'interval' ? f0.every : 2);
  const [reminders, setReminders] = useState<string[]>(src?.reminders ?? []);
  const [nudge, setNudge] = useState(src?.nudge ?? true);
  const [showEmojis, setShowEmojis] = useState(false);

  useLayoutEffect(() => {
    nav.setOptions({ title: existing ? 'Edit habit' : 'New habit' });
  }, [nav, existing]);

  const frequency: Frequency =
    freq === 'weekdays' ? { type: 'weekdays', days } :
    freq === 'perWeek' ? { type: 'perWeek', times } :
    freq === 'interval' ? { type: 'interval', every } : { type: 'daily' };

  const addReminder = (edit?: number) => {
    const base = new Date();
    const cur = edit !== undefined ? reminders[edit] : '08:00';
    const [h, m] = cur.split(':').map(Number);
    base.setHours(h, m, 0, 0);
    DateTimePickerAndroid.open({
      value: base,
      mode: 'time',
      is24Hour: false,
      onValueChange: (_e, date) => {
        const hhmm = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
        const next = edit !== undefined ? reminders.map((r, i) => (i === edit ? hhmm : r)) : [...reminders, hhmm];
        setReminders([...new Set(next)].sort());
      },
    });
  };

  const save = async () => {
    const input = {
      name, emoji, color, category, motivation, kind,
      target: Number(target.replace(',', '.')) || 1, unit, frequency, reminders, nudge,
    };
    try {
      if (existing) actions.editHabit(existing.id, input);
      else actions.addHabit(input);
    } catch (e) {
      Alert.alert('Almost there', (e as Error).message);
      return;
    }
    if (reminders.length > 0 || nudge) await askPermission().catch(() => false);
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete habit?', `“${existing.name}” and all its history will be deleted. Archive it instead to keep the history.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Archive', onPress: () => { actions.setArchived(existing.id, true); router.dismissTo('/'); } },
      { text: 'Delete', style: 'destructive', onPress: () => { actions.deleteHabit(existing.id); router.dismissTo('/'); } },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <Pressable onPress={() => setShowEmojis((v) => !v)} style={[styles.bigIcon, { backgroundColor: tint(color, 0.22, t.bg) }]}>
          <Text style={{ fontSize: 44 }}>{emoji}</Text>
        </Pressable>
        <Text style={{ color: t.muted, fontSize: 12 }}>Tap to change icon</Text>
      </View>
      {showEmojis && (
        <Card style={styles.grid}>
          {EMOJIS.map((e) => (
            <Pressable key={e} onPress={() => { setEmoji(e); setShowEmojis(false); }} style={[styles.emojiCell, e === emoji && { backgroundColor: tint(color, 0.3, t.card) }]}>
              <Text style={{ fontSize: 26 }}>{e}</Text>
            </Pressable>
          ))}
        </Card>
      )}

      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Read before bed" autoFocus={!src} maxLength={60} />

      <View style={styles.colors}>
        {HABIT_COLORS.map((c) => (
          <Pressable key={c} onPress={() => setColor(c)} style={[styles.swatch, { backgroundColor: c, borderColor: c === color ? t.text : 'transparent' }]} />
        ))}
      </View>

      <SectionTitle>Goal</SectionTitle>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Yes / No" selected={kind === 'check'} color={color} onPress={() => setKind('check')} />
          <Chip label="Amount" selected={kind === 'count'} color={color} onPress={() => setKind('count')} />
        </View>
        {kind === 'count' && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="Target per day" value={target} onChangeText={setTarget} keyboardType="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Field label="Unit" value={unit} onChangeText={setUnit} placeholder="glasses, pages, min" /></View>
          </View>
        )}
      </Card>

      <SectionTitle>How often</SectionTitle>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label="Every day" selected={freq === 'daily'} color={color} onPress={() => setFreq('daily')} />
          <Chip label="Some days" selected={freq === 'weekdays'} color={color} onPress={() => setFreq('weekdays')} />
          <Chip label="Times a week" selected={freq === 'perWeek'} color={color} onPress={() => setFreq('perWeek')} />
          <Chip label="Every few days" selected={freq === 'interval'} color={color} onPress={() => setFreq('interval')} />
        </View>
        {freq === 'weekdays' && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const on = days.includes(d);
              return (
                <Pressable key={d} onPress={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                  style={[styles.dayBtn, { backgroundColor: on ? color : t.cardAlt }]}>
                  <Text style={{ color: on ? '#fff' : t.muted, fontWeight: '700', fontSize: 12 }}>{WEEKDAY_SHORT[d]}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {freq === 'perWeek' && <Stepper value={times} min={1} max={6} onChange={setTimes} suffix={times === 1 ? 'time a week' : 'times a week'} />}
        {freq === 'interval' && <Stepper value={every} min={2} max={30} onChange={setEvery} suffix="days apart" />}
        <Text style={{ color: t.muted, fontSize: 13 }}>
          {freq === 'perWeek' ? 'Do it on any days you like. Reminders stop once you hit the weekly goal.' :
            freq === 'interval' ? 'Counted from the day you start.' :
            'Streaks only count the days you schedule.'}
        </Text>
      </Card>

      <SectionTitle>Reminders</SectionTitle>
      <Card style={{ gap: 4 }}>
        {reminders.map((r, i) => (
          <View key={r} style={styles.reminder}>
            <Pressable onPress={() => addReminder(i)} style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontSize: 18, fontWeight: '700' }}>🔔 {formatTime(r)}</Text>
            </Pressable>
            <Pressable onPress={() => setReminders(reminders.filter((x) => x !== r))} hitSlop={10}>
              <Text style={{ color: t.danger, fontWeight: '700' }}>Remove</Text>
            </Pressable>
          </View>
        ))}
        <Pressable onPress={() => addReminder()} style={{ paddingVertical: 10 }}>
          <Text style={{ color, fontWeight: '700', fontSize: 16 }}>+ Add a reminder time</Text>
        </Pressable>
        <Text style={{ color: t.muted, fontSize: 13 }}>Reminders are skipped automatically on days you've already done it.</Text>
        <ToggleRow title="Evening nudge" subtitle="One gentle reminder in the evening if it's still not done" value={nudge} onChange={setNudge} />
      </Card>

      <SectionTitle>Why it matters</SectionTitle>
      <Field value={motivation} onChangeText={setMotivation} placeholder="e.g. To have energy for my kids" multiline maxLength={140} />

      <SectionTitle>Category</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CATEGORIES.map((c) => <Chip key={c} label={c} selected={c === category} color={color} onPress={() => setCategory(c)} />)}
      </View>

      <View style={{ height: 8 }} />
      <Button title={existing ? 'Save changes' : 'Create habit'} color={color} onPress={save} />
      {existing && <Button title="Delete or archive" kind="danger" onPress={remove} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bigIcon: { width: 92, height: 92, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  emojiCell: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 4 },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 3 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dayBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  reminder: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
});
