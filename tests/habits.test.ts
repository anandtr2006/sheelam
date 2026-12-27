/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween, lastNDays, startOfWeek, toKey, fromKey } from '../src/lib/dates.ts';
import {
  bestStreak, completionRate, createHabit, currentStreak, daySummary, frequencyLabel,
  increment, isDone, needsAction, parseBackup, perfectDayStreak, setSkipped, showsOnDay,
  strength, toggle, completionsByMonth, applyInput, splitOptions, stepLabel, stepOf, isLocked, targetOn, nextGrowth, setValue,
} from '../src/lib/habits.ts';
import type { Habit } from '../src/lib/types.ts';
import { searchEmoji } from '../src/lib/emojiSearch.ts';
import { iconText, isLucide, lucideIcon, nameWords, searchLucide } from '../src/lib/icons.ts';

// 2026-12-21 is a Monday. Weeks start on Monday (1) unless a test says otherwise.
const TODAY = '2026-12-21';
const WS = 1 as const;

function withDone(h: Habit, keys: string[]): Habit {
  return keys.reduce((acc, k) => toggle(acc, k, TODAY), h);
}
const daily = (done: string[] = [], createdAt = '2026-12-01') =>
  withDone(createHabit({ name: 'Read' }, createdAt), done);

test('dates: keys round-trip and cross month, year and leap-day boundaries', () => {
  assert.equal(toKey(fromKey('2026-03-09')), '2026-03-09');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(daysBetween('2026-01-31', '2026-02-01'), 1);
  assert.equal(daysBetween('2026-03-01', '2026-11-01'), 245);
  assert.deepEqual(lastNDays('2026-01-02', 3), ['2025-12-31', '2026-01-01', '2026-01-02']);
  assert.equal(startOfWeek('2026-12-27', 1), '2026-12-21'); // Sunday → Monday before
  assert.equal(startOfWeek('2026-12-27', 0), '2026-12-27');
});

test('createHabit validates and normalises input', () => {
  assert.throws(() => createHabit({ name: '  ' }, TODAY), /name/);
  assert.throws(() => createHabit({ name: 'x', frequency: { type: 'weekdays', days: [] } }, TODAY), /day/);
  const h = createHabit({
    name: ' Walk ', kind: 'count', target: 8000.4, unit: ' steps ',
    frequency: { type: 'weekdays', days: [3, 1, 1, 9] }, reminders: ['07:30', 'bad', '07:30', '18:00'],
  }, TODAY);
  assert.equal(h.name, 'Walk');
  assert.equal(h.target, 8000);
  assert.equal(h.unit, 'steps');
  assert.deepEqual(h.frequency, { type: 'weekdays', days: [1, 3] });
  assert.deepEqual(h.reminders, ['07:30', '18:00']);
  // Seven days a week is just "daily".
  assert.deepEqual(createHabit({ name: 'x', frequency: { type: 'perWeek', times: 7 } }, TODAY).frequency, { type: 'daily' });
});

test('toggle checks and unchecks, ignores the future, and back-fills the start date', () => {
  let h = daily([], TODAY);
  h = toggle(h, TODAY, TODAY);
  assert.ok(isDone(h, TODAY));
  h = toggle(h, TODAY, TODAY);
  assert.ok(!isDone(h, TODAY));
  assert.equal(toggle(h, '2026-12-22', TODAY), h);
  h = toggle(h, '2026-12-10', TODAY);
  assert.equal(h.createdAt, '2026-12-10');
});

test('count habits are done only when the target is reached', () => {
  let h = createHabit({ name: 'Water', kind: 'count', target: 8, unit: 'glasses' }, TODAY);
  h = increment(h, TODAY, 5, TODAY);
  assert.ok(!isDone(h, TODAY));
  h = increment(h, TODAY, 3, TODAY);
  assert.ok(isDone(h, TODAY));
  h = toggle(h, TODAY, TODAY); // tapping a finished count habit clears it
  assert.ok(!isDone(h, TODAY));
});

test('current streak survives an open today and breaks on a missed day', () => {
  const h = daily(['2026-12-18', '2026-12-19', '2026-12-20']);
  assert.deepEqual(currentStreak(h, TODAY, WS), { count: 3, unit: 'day' });
  assert.equal(currentStreak(toggle(h, TODAY, TODAY), TODAY, WS).count, 4);
  assert.equal(currentStreak(daily(['2026-12-17', '2026-12-19', '2026-12-20']), TODAY, WS).count, 2);
});

test('rest days and unscheduled days neither break nor extend a streak', () => {
  let h = daily(['2026-12-18', '2026-12-20']);
  h = setSkipped(h, '2026-12-19', true, TODAY);
  assert.equal(currentStreak(h, TODAY, WS).count, 2);
  // Mon/Wed/Fri habit: Mon 14, Wed 16, Fri 18 done; today (Mon) still open.
  const gym = withDone(createHabit({ name: 'Gym', frequency: { type: 'weekdays', days: [1, 3, 5] } }, '2026-12-01'),
    ['2026-12-14', '2026-12-16', '2026-12-18']);
  assert.equal(currentStreak(gym, TODAY, WS).count, 3);
  assert.equal(bestStreak(gym, TODAY, WS).count, 3);
});

test('interval habits are due every N days from the start', () => {
  const h = createHabit({ name: 'Water plants', frequency: { type: 'interval', every: 3 } }, '2026-12-15');
  assert.ok(needsAction(h, '2026-12-15', WS));
  assert.ok(!needsAction(h, '2026-12-16', WS));
  assert.ok(needsAction(h, '2026-12-18', WS));
  assert.ok(needsAction(h, TODAY, WS));
  const done = withDone(h, ['2026-12-15', '2026-12-18']);
  assert.equal(currentStreak(done, TODAY, WS).count, 2);
});

test('weekly quota habits stop asking once the quota is met and streak in weeks', () => {
  const base = createHabit({ name: 'Run', frequency: { type: 'perWeek', times: 2 } }, '2026-11-30');
  // Weeks of Nov 30 and Dec 7: quota met. Week of Dec 14: 1 run. This week: open.
  let h = withDone(base, ['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-12', '2026-12-16']);
  assert.equal(currentStreak(h, TODAY, WS).count, 0); // last week missed, this week still open
  assert.equal(bestStreak(h, TODAY, WS).count, 2);
  h = withDone(h, [TODAY]);
  assert.ok(showsOnDay(h, TODAY, WS));
  assert.ok(!needsAction(h, TODAY, WS)); // done today
  assert.ok(needsAction(h, '2026-12-17', WS)); // last week's quota was never met
  const later = '2026-12-23';
  const met = toggle(h, '2026-12-22', later);
  assert.ok(!needsAction(met, later, WS)); // 2 of 2 this week: stop asking
  assert.equal(currentStreak(met, later, WS).count, 1);
  assert.equal(frequencyLabel(h.frequency), '2× a week');
});

test('strength grows with consistency and does not drop to zero after one miss', () => {
  const days = lastNDays('2026-12-20', 20);
  const steady = daily(days, days[0]);
  const s1 = strength(steady, TODAY, WS);
  const slipped = daily(days.filter((d) => d !== '2026-12-20'), days[0]);
  const s2 = strength(slipped, TODAY, WS);
  assert.ok(s1 > 60, `steady ${s1}`);
  assert.ok(s2 > 40 && s2 < s1, `slipped ${s2}`);
  assert.equal(strength(daily([], TODAY), TODAY, WS), 0);
});

test('completion rate leaves out days before the habit and an open today', () => {
  const h = daily(['2026-12-19', '2026-12-20'], '2026-12-18');
  assert.equal(completionRate(h, TODAY, WS), 2 / 3);
  assert.equal(completionRate(daily([], TODAY), TODAY, WS), null);
});

test('day summary and perfect-day streak', () => {
  const gym = createHabit({ name: 'Gym', frequency: { type: 'weekdays', days: [2] } }, '2026-12-01'); // Tuesdays
  const read = daily(['2026-12-19', '2026-12-20', TODAY], '2026-12-19');
  const walk = daily(['2026-12-19', '2026-12-20'], '2026-12-19');
  const old = { ...daily(), archived: true };
  assert.deepEqual(daySummary([gym, read, walk, old], TODAY, WS), { total: 2, done: 1 });
  assert.equal(perfectDayStreak([read, walk], TODAY, WS), 2);
});

test('completions by month', () => {
  const h = daily(['2026-11-30', '2026-12-01', '2026-12-02'], '2026-11-01');
  assert.deepEqual(completionsByMonth(h, TODAY, 2), [{ month: '2026-11', count: 1 }, { month: '2026-12', count: 2 }]);
});

test('parseBackup cleans data and rejects junk', () => {
  assert.throws(() => parseBackup({ nope: 1 }, TODAY), /not a Sheelam backup/);
  assert.throws(() => parseBackup({ habits: [{ name: '' }] }, TODAY), /no name/);
  const s = parseBackup({
    habits: [{ name: 'Yoga', frequency: { type: 'weekdays', days: [] }, log: { '2026-12-01': { value: 1 }, bad: { value: 1 } } }],
    settings: { weekStart: 0 },
  }, TODAY);
  const [h] = s.habits;
  assert.equal(h.name, 'Yoga');
  assert.deepEqual(h.frequency, { type: 'daily' });
  assert.deepEqual(Object.keys(h.log), ['2026-12-01']);
  assert.equal(h.createdAt, '2026-12-01');
  assert.equal(s.settings.weekStart, 0);
  assert.equal(s.settings.nudgeTime, '21:00');
});

test('firstEmoji keeps one whole emoji typed from the keyboard', async () => {
  const { firstEmoji } = await import('../src/lib/templates.ts');
  assert.equal(firstEmoji('📚'), '📚');
  assert.equal(firstEmoji('📚📖'), '📚');
  assert.equal(firstEmoji('👨‍👩‍👧 family'), '👨‍👩‍👧');
  assert.equal(firstEmoji('👍🏽'), '👍🏽');
  assert.equal(firstEmoji('🇮🇳'), '🇮🇳');
  assert.equal(firstEmoji('✍️'), '✍️');
  assert.equal(firstEmoji('abc'), null);
  assert.equal(firstEmoji(''), null);
});

test('check-in size: timed habits split into equal blocks', () => {
  const med = createHabit({ name: 'Meditate', kind: 'count', target: 10, unit: 'min' }, TODAY);
  assert.equal(stepOf(med), 10); // one 10 minute block by default
  assert.deepEqual(splitOptions(10), [10, 5, 2, 1]);
  assert.equal(stepLabel(10, 5, 'min'), '2 × 5 min');
  assert.equal(stepLabel(10, 10, 'min'), '1 × 10 min');
  assert.equal(stepLabel(10, 3, 'min'), '3 min each');

  const twoByFive = applyInput(med, { name: 'Meditate', kind: 'count', target: 10, unit: 'min', step: 5 });
  assert.equal(stepOf(twoByFive), 5);
  let h = increment(twoByFive, TODAY, stepOf(twoByFive), TODAY);
  assert.equal(isDone(h, TODAY), false);
  h = increment(h, TODAY, stepOf(h), TODAY);
  assert.equal(isDone(h, TODAY), true);

  // Non-timed habits keep counting one at a time; a step never exceeds the target.
  assert.equal(stepOf(createHabit({ name: 'Water', kind: 'count', target: 8, unit: 'glasses' }, TODAY)), 1);
  assert.equal(stepOf(applyInput(med, { name: 'M', kind: 'count', target: 10, unit: 'min', step: 50 })), 10);
  // Older saved habits without a step still work, and backups keep it.
  const { step: _drop, ...old } = twoByFive;
  assert.equal(stepOf(old as Habit), 10);
  const restored = parseBackup(JSON.parse(JSON.stringify({ version: 1, habits: [twoByFive], settings: {} })), TODAY);
  assert.equal(stepOf(restored.habits[0]), 5);
});

test('days lock at midnight: only today can be changed', () => {
  assert.equal(isLocked(TODAY, TODAY), false);
  assert.equal(isLocked('2026-12-20', TODAY), true); // yesterday
  assert.equal(isLocked('2026-12-01', TODAY), true);
  assert.equal(isLocked('2026-12-22', TODAY), true); // tomorrow
});

test('emoji search finds icons by word, including partial words', () => {
  assert.ok(searchEmoji('Rubi').includes('🧩'));
  assert.ok(searchEmoji('book').includes('📚'));
  assert.equal(searchEmoji('run')[0], '🏃');
  assert.deepEqual(searchEmoji('zzqx'), []);
  assert.deepEqual(searchEmoji('  '), []);
});

test('growing target: +1 every week, past days keep their goal', () => {
  // Created Monday 30 Nov with 8 push-ups, +1 every week, up to 10.
  const h0 = createHabit({ name: 'Push-ups', kind: 'count', target: 8, unit: 'push-ups', growth: { by: 1, every: 1, per: 'week', max: 10 } }, '2026-11-30');
  assert.equal(targetOn(h0, '2026-11-30'), 8);
  assert.equal(targetOn(h0, '2026-12-06'), 8);
  assert.equal(targetOn(h0, '2026-12-07'), 9);
  assert.equal(targetOn(h0, '2026-12-14'), 10);
  assert.equal(targetOn(h0, TODAY), 10); // capped
  assert.equal(nextGrowth(h0, '2026-12-01')?.day, '2026-12-07');
  assert.equal(nextGrowth(h0, TODAY), null);

  // 9 push-ups was enough on 7 Dec but not on 14 Dec.
  let h = setValue(h0, '2026-12-07', 9, TODAY);
  h = setValue(h, '2026-12-14', 9, TODAY);
  assert.equal(isDone(h, '2026-12-07'), true);
  assert.equal(isDone(h, '2026-12-14'), false);

  // Changing the plan today keeps the old goals for earlier days.
  const edited = applyInput(h, { name: 'Push-ups', kind: 'count', target: 20, unit: 'push-ups', growth: null }, TODAY);
  assert.equal(targetOn(edited, TODAY), 20);
  assert.equal(targetOn(edited, '2026-12-07'), 9);
  assert.equal(isDone(edited, '2026-12-07'), true);

  // Monthly growth counts whole months.
  const m = createHabit({ name: 'Read', kind: 'count', target: 10, unit: 'pages', growth: { by: 5, every: 1, per: 'month' } }, '2026-01-31');
  assert.equal(targetOn(m, '2026-02-28'), 10);
  assert.equal(targetOn(m, '2026-03-31'), 20);

  // Without growth nothing changes.
  const plain = createHabit({ name: 'Water', kind: 'count', target: 8, unit: 'glasses' }, '2026-01-01');
  assert.equal(targetOn(plain, TODAY), 8);
  assert.equal(nextGrowth(plain, TODAY), null);
});

test('lucide icons: stored as lucide:Name, searchable by words in the name', () => {
  assert.deepEqual(nameWords('BookOpenText'), ['book', 'open', 'text']);
  assert.deepEqual(nameWords('Gamepad2'), ['gamepad2']);
  const names = ['BookOpen', 'Book', 'Dumbbell', 'Droplet', 'GlassWater', 'Puzzle', 'PersonRunning'];
  assert.equal(searchLucide('book', names)[0], 'Book');
  assert.ok(searchLucide('read', names).includes('BookOpen'));
  assert.ok(searchLucide('water', names).includes('GlassWater'));
  assert.ok(searchLucide('Rubi', names).includes('Puzzle'));
  assert.ok(searchLucide('run', names).includes('PersonRunning'));
  assert.equal(iconText(lucideIcon('Book')), '');
  assert.equal(iconText('📚'), '📚');
  assert.equal(isLucide('lucide:Book'), true);
});

test('categories: add, rename (habits follow), merge, delete (habits move to Other)', async () => {
  const { addCategory, allCategories, deleteCategory, emptyState, renameCategory } = await import('../src/lib/habits.ts');
  const B = ['Health', 'Mind', 'Other'];
  let s = emptyState();
  s = addCategory(s, '  Home   chores ', B);
  assert.deepEqual(s.settings.customCategories, ['Home chores']);
  assert.equal(addCategory(s, 'home CHORES', B), s, 'no duplicates');
  assert.equal(addCategory(s, 'health', B), s, 'no copy of a built-in');
  const h = { ...createHabit({ name: 'Laundry', emoji: '🧺', color: '#000' }, TODAY, 0), category: 'Home chores' };
  s = { ...s, habits: [h] };
  s = renameCategory(s, 'Home chores', 'House', B);
  assert.deepEqual(s.settings.customCategories, ['House']);
  assert.equal(s.habits[0].category, 'House');
  s = addCategory(s, 'Family', B);
  s = renameCategory(s, 'House', 'family', B);
  assert.deepEqual(s.settings.customCategories, ['Family'], 'renaming onto an existing one merges');
  assert.equal(s.habits[0].category, 'Family');
  assert.deepEqual(allCategories(s, B).map((c) => c.name), ['Health', 'Mind', 'Other', 'Family']);
  s = deleteCategory(s, 'Family', B);
  assert.deepEqual(s.settings.customCategories, []);
  assert.equal(s.habits.length, 1);
  assert.equal(s.habits[0].category, 'Other');
  assert.equal(deleteCategory(s, 'Health', B), s, 'built-ins stay');
});

test('a one-go habit completes the grown target in one tap', async () => {
  const { stepFor, tapAmount, widgetTap, slotsOf, goal } = await import('../src/lib/habits.ts');
  const day0 = '2026-12-23';
  const day4 = '2026-12-27';
  const h = { ...createHabit({ name: 'Squats' }, '2026-12-23'), kind: 'count', target: 10, step: 10, unit: 'squats', createdAt: day0, growth: { by: 1, every: 1, per: 'day' }, log: {} } as any;
  assert.equal(goal(h, day4), 14);
  assert.equal(stepFor(h, day4), 14);
  assert.equal(tapAmount(h, day4, 0), 14);
  assert.equal(slotsOf(h, day4).count, 1);
  assert.equal(widgetTap(h, day4).log[day4].value, 14);
});

test('smaller blocks keep their size and the last tap only adds what is left', async () => {
  const { stepFor, tapAmount, slotsOf } = await import('../src/lib/habits.ts');
  const day4 = '2026-12-27';
  const h = { ...createHabit({ name: 'Squats' }, '2026-12-23'), kind: 'count', target: 10, step: 5, unit: 'squats', createdAt: '2026-12-23', growth: { by: 1, every: 1, per: 'day' }, log: {} } as any;
  assert.equal(stepFor(h, day4), 5);
  assert.equal(tapAmount(h, day4, 10), 4);
  assert.equal(tapAmount(h, day4, 14), 0);
  assert.equal(slotsOf(h, day4).count, 3);
});
