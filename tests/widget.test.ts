import { test } from 'node:test';
import assert from 'node:assert/strict';
import { icons } from 'lucide';
import { createHabit, isDone, slotsOf, tapSlot, widgetTap } from '../src/lib/habits.ts';
import { EMOJI_TO_LUCIDE, widgetLucide } from '../src/lib/icons.ts';
import { bubbleSvg, type IconNode } from '../src/lib/widgetSvg.ts';

const DAY = '2026-12-22';

test('widget: emoji habits get a matching Lucide icon, others keep the emoji', () => {
  assert.equal(widgetLucide('lucide:Dumbbell'), 'Dumbbell');
  assert.equal(widgetLucide('📚'), 'Library');
  assert.equal(widgetLucide('🦄'), null);
  const all = icons as unknown as Record<string, unknown>;
  for (const name of Object.values(EMOJI_TO_LUCIDE)) assert.ok(all[name], `${name} exists in lucide`);
});

test('widget: bubble svg draws the ring and the icon', () => {
  const node = (icons as unknown as Record<string, IconNode>).BookOpen;
  const half = bubbleSvg({ size: 46, progress: 0.5, color: '#F5B40A', track: '#123', fill: '#000', done: false, icon: node });
  assert.match(half, /^<svg /);
  assert.match(half, /stroke-dasharray/);
  assert.match(half, /<path d="M12 5v16"\/>/);
  const done = bubbleSvg({ size: 46, progress: 1, color: '#F5B40A', track: '#123', fill: '#000', done: true, icon: node });
  assert.doesNotMatch(done, /stroke-dasharray/);
  assert.match(done, /fill="#F5B40A"/);
});

test('widget: a tap adds one check-in, caps at the target, and a tap on done undoes', () => {
  let h = createHabit({ name: 'Meditate', emoji: '🪷', color: '#000', kind: 'count', target: 10, unit: 'min', step: 5 }, DAY, 0);
  h = widgetTap(h, DAY);
  assert.equal(h.log[DAY]?.value, 5);
  h = widgetTap(h, DAY);
  assert.ok(isDone(h, DAY));
  h = widgetTap(h, DAY);
  assert.equal(h.log[DAY]?.value ?? 0, 0);
  let c = createHabit({ name: 'Push-ups', emoji: '💪', color: '#000', kind: 'count', target: 8, unit: 'reps', step: 3 }, DAY, 0);
  c = widgetTap(widgetTap(widgetTap(c, DAY), DAY), DAY);
  assert.equal(c.log[DAY]?.value, 8);
  let y = createHabit({ name: 'Walk', emoji: '🚶', color: '#000' }, DAY, 0);
  y = widgetTap(y, DAY);
  assert.ok(isDone(y, DAY));
});

test('widget: one slot per check-in; tapping fills up to it, tapping a filled one empties it', () => {
  let h = createHabit({ name: 'Push-ups', emoji: '💪', color: '#000', kind: 'count', target: 8, unit: 'reps', step: 3 }, DAY, 0);
  assert.equal(slotsOf(h, DAY).count, 3);
  h = tapSlot(h, DAY, 1);
  assert.equal(h.log[DAY]?.value, 6);
  assert.deepEqual(slotsOf(h, DAY).fills, [1, 1, 0]);
  h = tapSlot(h, DAY, 2);
  assert.equal(h.log[DAY]?.value, 8);
  assert.ok(isDone(h, DAY));
  h = tapSlot(h, DAY, 1);
  assert.equal(h.log[DAY]?.value, 3);
  const yes = createHabit({ name: 'Walk', emoji: '🚶', color: '#000' }, DAY, 0);
  assert.equal(slotsOf(yes, DAY).count, 1);
  assert.ok(isDone(tapSlot(yes, DAY, 0), DAY));
  const med = createHabit({ name: 'Meditate', emoji: '🪷', color: '#000', kind: 'count', target: 10, unit: 'min' }, DAY, 0);
  assert.equal(slotsOf(med, DAY).count, 1, 'a timed habit with no split is one check-in');
});

test('lock screen: percentage of today’s habits done', async () => {
  const { dayProgress, progressText } = await import('../src/lib/progress.ts');
  const { emptyState, toggle } = await import('../src/lib/habits.ts');
  const s = emptyState();
  assert.equal(progressText(dayProgress(s, DAY)).title, 'Today · nothing due');
  const a = createHabit({ name: 'A', emoji: '📚', color: '#000' }, DAY, 0);
  const b = createHabit({ name: 'B', emoji: '📚', color: '#000' }, DAY, 1);
  const c = createHabit({ name: 'C', emoji: '📚', color: '#000' }, DAY, 2);
  s.habits = [toggle(a, DAY, DAY), b, c];
  const p = dayProgress(s, DAY);
  assert.deepEqual(p, { done: 1, total: 3, pct: 33 });
  assert.equal(progressText(p).title, 'Today · 33% done');
  s.habits = s.habits.map((h) => (h.id === a.id ? h : toggle(h, DAY, DAY)));
  assert.equal(progressText(dayProgress(s, DAY)).title, 'Today · 100% done');
});
