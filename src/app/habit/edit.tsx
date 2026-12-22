// Create or edit a habit. Opened with ?id= to edit, ?template=g:i to start from an idea.
import React, { useLayoutEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Frequency, HabitKind } from '../../lib/types';
import { actions, useAppState, useHabit } from '../../lib/store';
import { CATEGORIES, TEMPLATES } from '../../lib/templates';
import { allCategories, cleanCategory, cleanGrowth, defaultStep, growthLabel, splitOptions, stepLabel, targetOn } from '../../lib/habits';
import { today } from '../../lib/dates';
import { FONTS, HABIT_COLORS, glass, shadow, tint, useTheme } from '../../lib/theme';
import { Backdrop, Sheen } from '../../components/Glass';
import { formatTime, WEEKDAY_SHORT } from '../../lib/dates';
import { askPermission } from '../../lib/reminders';
import { Button, Card, Chip, Divider, Field, SectionHeader, ToggleRow, Txt } from '../../components/ui';
import { EmojiPicker } from '../../components/EmojiPicker';
import { HabitIcon } from '../../components/HabitIcon';
import { Sheet } from '../../components/Sheet';

type FreqType = Frequency['type'];

function Stepper({ value, min, max, onChange, suffix, color }: {
  value: number; min: number; max: number; onChange: (n: number) => void; suffix: string; color: string;
}) {
  const t = useTheme();
  const btn = (icon: 'remove' | 'add', next: number, disabled: boolean) => (
    <Pressable disabled={disabled} onPress={() => onChange(next)} style={[styles.stepBtn, { backgroundColor: tint(color, 0.18, t.card), opacity: disabled ? 0.35 : 1 }]}>
      <Ionicons name={icon} size={20} color={color} />
    </Pressable>
  );
  return (
    <View style={styles.stepper}>
      {btn('remove', Math.max(min, value - 1), value <= min)}
      <View style={{ alignItems: 'center', minWidth: 120 }}>
        <Text style={{ color: t.text, fontFamily: FONTS.heavy, fontSize: 26 }}>{value}</Text>
        <Txt variant="caption">{suffix}</Txt>
      </View>
      {btn('add', Math.min(max, value + 1), value >= max)}
    </View>
  );
}

export default function EditHabit() {
  const t = useTheme();
  const nav = useNavigation();
  const insets = useSafeAreaInsets();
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
  const appState = useAppState();
  const categories = allCategories(appState, CATEGORIES);
  const [newCat, setNewCat] = useState<string | null>(null);
  const [editCat, setEditCat] = useState<{ from: string; to: string } | null>(null);
  const addNewCategory = () => {
    const name = cleanCategory(newCat ?? '');
    if (name) {
      const existingName = categories.find((c) => c.name.toLowerCase() === name.toLowerCase())?.name;
      if (!existingName) actions.addCategory(name);
      setCategory(existingName ?? name);
    }
    setNewCat(null);
  };
  const [motivation, setMotivation] = useState(src?.motivation ?? '');
  const [kind, setKind] = useState<HabitKind>(src?.kind ?? 'check');
  // A growing habit shows today's target; saving it unchanged keeps the original plan.
  const currentTarget = existing && existing.kind === 'count' ? targetOn(existing, today()) : src?.kind === 'count' ? src.target : 10;
  const [target, setTarget] = useState(String(currentTarget));
  const g0 = src && 'growth' in src ? src.growth ?? undefined : undefined;
  const [growOn, setGrowOn] = useState(!!g0);
  const [growBy, setGrowBy] = useState(String(g0?.by ?? 1));
  const [growEvery, setGrowEvery] = useState(String(g0?.every ?? 1));
  const [growPer, setGrowPer] = useState<'day' | 'week' | 'month'>(g0?.per ?? 'week');
  const [growMax, setGrowMax] = useState(g0?.max !== undefined ? String(g0.max) : '');
  const [unit, setUnit] = useState(src?.unit || 'min');
  const [step, setStep] = useState(src?.kind === 'count' && src.step ? String(src.step) : '');
  const f0 = src?.frequency ?? { type: 'daily' as const };
  const [freq, setFreq] = useState<FreqType>(f0.type);
  const [days, setDays] = useState<number[]>(f0.type === 'weekdays' ? f0.days : [1, 2, 3, 4, 5]);
  const [times, setTimes] = useState(f0.type === 'perWeek' ? f0.times : 3);
  const [every, setEvery] = useState(f0.type === 'interval' ? f0.every : 2);
  const [reminders, setReminders] = useState<string[]>(src?.reminders ?? []);
  const [nudge, setNudge] = useState(src?.nudge ?? true);
  // The browser design preview can open the picker straight away with ?pick.
  const [picking, setPicking] = useState(Platform.OS === 'web' && typeof window !== 'undefined' && window.location.search.includes('pick'));

  useLayoutEffect(() => {
    nav.setOptions({ title: existing ? 'Edit habit' : 'New habit' });
  }, [nav, existing]);

  const frequency: Frequency =
    freq === 'weekdays' ? { type: 'weekdays', days } :
    freq === 'perWeek' ? { type: 'perWeek', times } :
    freq === 'interval' ? { type: 'interval', every } : { type: 'daily' };

  const pickTime = (edit?: number) => {
    const base = new Date();
    const cur = edit !== undefined ? reminders[edit] : '08:00';
    const [h, m] = cur.split(':').map(Number);
    base.setHours(h, m, 0, 0);
    const apply = (date: Date) => {
      const hhmm = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
      const next = edit !== undefined ? reminders.map((r, i) => (i === edit ? hhmm : r)) : [...reminders, hhmm];
      setReminders([...new Set(next)].sort());
    };
    if (Platform.OS !== 'android') return apply(base);
    DateTimePickerAndroid.open({ value: base, mode: 'time', is24Hour: false, onValueChange: (_e, date) => apply(date) });
  };

  const targetNum = Math.max(1, Math.round(Number(target.replace(',', '.')) || 1));
  const stepNum = Math.min(targetNum, Number(step.replace(',', '.')) || defaultStep(targetNum, unit));
  const splits = splitOptions(targetNum);
  const growth = growOn
    ? cleanGrowth({
        by: Number(growBy.replace(',', '.')) || 0,
        every: Number(growEvery) || 0,
        per: growPer,
        max: growMax.trim() ? Number(growMax) : undefined,
      }, targetNum)
    : undefined;

  const save = async () => {
    const input = {
      name, emoji, color, category, motivation, kind,
      target: targetNum, unit, step: Number(step.replace(',', '.')) || undefined, frequency, reminders, nudge,
      growth: growth ?? null,
    };
    // Unchanged growing target: keep the original starting point so growth stays on schedule.
    if (existing && existing.kind === 'count' && kind === 'count' && targetNum === currentTarget
      && JSON.stringify(growth ?? null) === JSON.stringify(existing.growth ?? null)) {
      input.target = existing.target;
    }
    if (growOn && !growth) {
      Alert.alert('Almost there', 'Set how much to add and how often, or turn off “Increase over time”.');
      return;
    }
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

  const freqHelp =
    freq === 'perWeek' ? 'Any days you like. Reminders stop once you hit the weekly goal.' :
    freq === 'interval' ? 'Counted from the day you start.' :
    freq === 'weekdays' ? 'Streaks only count the days you pick.' : 'Every single day.';

  return (
    <View style={{ flex: 1 }}>
      <Backdrop calm />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 120, gap: 10 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Pressable onPress={() => setPicking(true)} style={[styles.bigIcon, shadow(t, 2), { backgroundColor: tint(color, t.dark ? 0.3 : 0.2, t.card) }]}>
            <HabitIcon icon={emoji} size={58} color={color} />
            <View style={[styles.editBadge, { backgroundColor: t.accent, borderColor: t.bg }]}>
              <Ionicons name="pencil" size={13} color={t.onAccent} />
            </View>
          </Pressable>
          <Txt variant="caption">Tap to pick an emoji or icon</Txt>
        </View>

        <Field value={name} onChangeText={setName} placeholder="Habit name, e.g. Read before bed" autoFocus={!src} maxLength={60}
          style={{ fontSize: 18, fontFamily: FONTS.bold, textAlign: 'center' }} />

        <View style={styles.colors}>
          {HABIT_COLORS.map((c) => (
            <Pressable key={c} onPress={() => setColor(c)} style={[styles.swatchRing, { borderColor: c === color ? c : 'transparent' }]}>
              <View style={[styles.swatch, { backgroundColor: c }]}>
                {c === color && <Ionicons name="checkmark" size={16} color="#fff" />}
              </View>
            </Pressable>
          ))}
        </View>

        <SectionHeader title="Goal" />
        <Card style={{ gap: 14 }}>
          <View style={styles.segment}>
            {([['check', 'Yes or no', 'checkmark-circle'], ['count', 'Count or time', 'speedometer']] as const).map(([k, label, icon]) => {
              const on = kind === k;
              return (
                <Pressable key={k} onPress={() => setKind(k)} style={[styles.segBtn, { backgroundColor: on ? color + '33' : t.glass, borderColor: on ? color : t.glassBorder }]}>
                  <Ionicons name={icon} size={22} color={on ? color : t.muted} />
                  <Text style={{ color: on ? t.text : t.muted, fontFamily: FONTS.bold, fontSize: 14 }}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          {kind === 'count' && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Field label="Daily target" value={target} onChangeText={setTarget} keyboardType="decimal-pad" /></View>
              <View style={{ flex: 1.3 }}><Field label="Unit" value={unit} onChangeText={setUnit} placeholder="pages, glasses, min" /></View>
            </View>
          )}
          {kind === 'count' && (
            <View style={{ gap: 10 }}>
              <Txt variant="caption">Count anything (push-ups, glasses, pages) or time it with a unit like min.</Txt>
              <Txt variant="label">Each check-in</Txt>
              <View style={styles.wrap}>
                {splits.map((s) => (
                  <Chip key={s} label={stepLabel(targetNum, s, unit)} selected={stepNum === s} color={color} onPress={() => setStep(String(s))} />
                ))}
              </View>
              <Field
                value={step}
                onChangeText={setStep}
                keyboardType="decimal-pad"
                placeholder={`Or any amount per tap (now ${stepNum}${unit ? ` ${unit}` : ''})`}
              />
              <Txt variant="caption">
                {stepNum >= targetNum
                  ? 'One tap completes the day.'
                  : `Each tap on the circle adds ${stepNum}${unit ? ` ${unit}` : ''}. ${Math.ceil(targetNum / stepNum)} taps complete the day.`}
              </Txt>
            </View>
          )}
          {kind === 'count' && (
            <View style={{ gap: 10 }}>
              <Divider />
              <ToggleRow
                icon="trending-up"
                iconColor={color}
                title="Increase over time"
                subtitle="Optional. Grow the target step by step."
                value={growOn}
                onChange={setGrowOn}
              />
              {growOn && (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ flex: 1 }}><Field label={`Add${unit ? ` (${unit})` : ''}`} value={growBy} onChangeText={setGrowBy} keyboardType="decimal-pad" /></View>
                    <View style={{ flex: 1 }}><Field label="Every" value={growEvery} onChangeText={setGrowEvery} keyboardType="number-pad" /></View>
                  </View>
                  <View style={styles.wrap}>
                    {(['day', 'week', 'month'] as const).map((p) => (
                      <Chip key={p} label={Number(growEvery) > 1 ? `${p}s` : p} selected={growPer === p} color={color} onPress={() => setGrowPer(p)} />
                    ))}
                  </View>
                  <Field label="Stop at (optional)" value={growMax} onChangeText={setGrowMax} keyboardType="number-pad" placeholder="No limit" />
                  <Txt variant="caption">
                    {growth
                      ? `Starts at ${targetNum}${unit ? ` ${unit}` : ''} a day, then ${growthLabel(growth, unit)}. Past days keep the target they had.`
                      : 'Enter how much to add and how often.'}
                  </Txt>
                </View>
              )}
            </View>
          )}
        </Card>

        <SectionHeader title="How often" />
        <Card style={{ gap: 14 }}>
          <View style={styles.wrap}>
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
                    style={[styles.dayBtn, { backgroundColor: on ? color : t.glass, borderWidth: 1, borderColor: on ? color : t.glassBorder }]}>
                    <Text style={{ color: on ? '#fff' : t.muted, fontFamily: FONTS.bold, fontSize: 12.5 }}>{WEEKDAY_SHORT[d].slice(0, 2)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {freq === 'perWeek' && <Stepper value={times} min={1} max={6} onChange={setTimes} suffix={times === 1 ? 'time a week' : 'times a week'} color={color} />}
          {freq === 'interval' && <Stepper value={every} min={2} max={30} onChange={setEvery} suffix="days apart" color={color} />}
          <Txt variant="caption">{freqHelp}</Txt>
        </Card>

        <SectionHeader title="Reminders" />
        <Card style={{ paddingVertical: 8 }}>
          {reminders.map((r, i) => (
            <View key={r}>
              <View style={styles.reminder}>
                <Ionicons name="alarm-outline" size={22} color={color} />
                <Pressable onPress={() => pickTime(i)} style={{ flex: 1 }}>
                  <Text style={{ color: t.text, fontFamily: FONTS.heavy, fontSize: 20 }}>{formatTime(r)}</Text>
                </Pressable>
                <Pressable onPress={() => setReminders(reminders.filter((x) => x !== r))} hitSlop={10}>
                  <Ionicons name="close-circle" size={24} color={t.faint} />
                </Pressable>
              </View>
              <Divider />
            </View>
          ))}
          <Pressable onPress={() => pickTime()} style={styles.reminder}>
            <Ionicons name="add-circle" size={24} color={color} />
            <Text style={{ color, fontFamily: FONTS.bold, fontSize: 15 }}>Add a reminder time</Text>
          </Pressable>
          <Divider />
          <ToggleRow icon="moon" iconColor={color} title="Evening nudge" subtitle="One gentle reminder if it’s still not done" value={nudge} onChange={setNudge} />
        </Card>
        <Txt variant="caption" color={t.faint} style={{ paddingHorizontal: 6 }}>
          Reminders are skipped on days you’ve already done it.
        </Txt>

        <SectionHeader title="Why it matters" />
        <Field value={motivation} onChangeText={setMotivation} placeholder="e.g. To have more energy for my family" multiline maxLength={140} />

        <SectionHeader title="Category" />
        <View style={styles.wrap}>
          {categories.map((c) => (
            <Chip
              key={c.name}
              label={c.name}
              selected={c.name === category}
              color={color}
              onPress={() => setCategory(c.name)}
              onLongPress={c.custom ? () => setEditCat({ from: c.name, to: c.name }) : undefined}
            />
          ))}
          {newCat === null && <Chip label="New" icon="add" selected={false} onPress={() => setNewCat('')} />}
        </View>
        {newCat !== null && (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Field value={newCat} onChangeText={setNewCat} placeholder="Name your category" autoFocus maxLength={24} returnKeyType="done" onSubmitEditing={addNewCategory} />
            </View>
            <Button title="Add" onPress={addNewCategory} />
          </View>
        )}
        {categories.some((c) => c.custom) && (
          <Txt variant="caption" color={t.faint} style={{ paddingHorizontal: 6 }}>Long-press one of your categories to rename or delete it.</Txt>
        )}

        {existing && (
          <View style={{ marginTop: 16 }}>
            <Button title="Delete or archive" kind="danger" icon="trash-outline" onPress={remove} />
          </View>
        )}
      </ScrollView>

      {editCat && (
        <Sheet onClose={() => setEditCat(null)} style={{ gap: 12 }}>
          <Txt variant="title">Category</Txt>
          <Field value={editCat.to} onChangeText={(to) => setEditCat({ ...editCat, to })} maxLength={24} autoFocus />
          <Button
            title="Save name"
            onPress={() => {
              const to = cleanCategory(editCat.to);
              if (to && to !== editCat.from) {
                actions.renameCategory(editCat.from, to);
                const merged = categories.find((c) => c.name.toLowerCase() === to.toLowerCase() && c.name !== editCat.from)?.name;
                if (category === editCat.from) setCategory(merged ?? to);
              }
              setEditCat(null);
            }}
          />
          <Button
            title="Delete category"
            kind="danger"
            icon="trash-outline"
            onPress={() => {
              actions.deleteCategory(editCat.from);
              if (category === editCat.from) setCategory('Other');
              setEditCat(null);
            }}
          />
          <Txt variant="caption" color={t.faint}>Deleting keeps its habits. They move to Other.</Txt>
        </Sheet>
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 14, backgroundColor: t.bar, borderTopColor: t.glassEdge }]}>
        <Sheen radius={0} strength={0.6} />
        <Button title={existing ? 'Save changes' : 'Create habit'} icon={existing ? 'checkmark' : 'add'} onPress={save} />
      </View>

      {picking && <EmojiPicker value={emoji} color={color} onPick={setEmoji} onClose={() => setPicking(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bigIcon: { width: 100, height: 100, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  editBadge: { position: 'absolute', right: -4, bottom: -4, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginVertical: 6 },
  swatchRing: { padding: 3, borderRadius: 22, borderWidth: 2 },
  swatch: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', gap: 10 },
  segBtn: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 18, borderWidth: 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  stepBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  dayBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
