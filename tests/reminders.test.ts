/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planReminders } from '../src/lib/reminderPlan.ts';
import { createHabit, emptyState, toggle } from '../src/lib/habits.ts';
import { isNewer, parseVersion } from '../src/lib/semver.ts';
import { cleanNotes } from '../src/lib/releaseNotes.ts';
import type { AppState } from '../src/lib/types.ts';

const TODAY = '2026-12-21'; // Monday
const at = (h: number, m = 0) => new Date(2026, 11, 21, h, m);

function stateWith(...habits: AppState['habits']): AppState {
  return { ...emptyState(), habits };
}

test('reminders are planned at each time on due days, skipping times already past', () => {
  const h = createHabit({ name: 'Read', reminders: ['08:00', '20:00'], nudge: false }, TODAY);
  const plan = planReminders(stateWith(h), at(12), 3);
  const reminders = plan.filter((n) => n.type === 'reminder');
  assert.deepEqual(reminders.map((n) => n.id), [
    `r:${h.id}:2026-12-21:20:00`,
    `r:${h.id}:2026-12-22:08:00`, `r:${h.id}:2026-12-22:20:00`,
    `r:${h.id}:2026-12-23:08:00`, `r:${h.id}:2026-12-23:20:00`,
  ]);
});

test('no reminder or nudge for a habit already done today', () => {
  let h = createHabit({ name: 'Read', reminders: ['20:00'] }, TODAY);
  h = toggle(h, TODAY, TODAY);
  const plan = planReminders(stateWith(h), at(12), 1);
  assert.equal(plan.filter((n) => n.day === TODAY && n.type !== 'comeback').length, 0);
});

test('one evening nudge covers every open habit that wants one', () => {
  const a = createHabit({ name: 'Read', nudge: true }, TODAY);
  const b = createHabit({ name: 'Walk', nudge: true }, TODAY);
  const c = createHabit({ name: 'Quiet', nudge: false }, TODAY);
  const nudges = planReminders(stateWith(a, b, c), at(12), 1).filter((n) => n.type === 'nudge');
  assert.equal(nudges.length, 1);
  assert.equal(nudges[0].title, '2 habits still open today');
  assert.equal(nudges[0].date.getHours(), 21);
  // A single open habit gets a personal nudge with action buttons.
  const solo = planReminders(stateWith(a), at(12), 1).find((n) => n.type === 'nudge');
  assert.equal(solo?.habitId, a.id);
});

test('habits not scheduled on a day get no reminders that day', () => {
  const gym = createHabit({ name: 'Gym', frequency: { type: 'weekdays', days: [2] }, reminders: ['07:00'], nudge: false }, TODAY);
  const plan = planReminders(stateWith(gym), at(6), 7).filter((n) => n.type === 'reminder');
  assert.deepEqual(plan.map((n) => n.day), ['2026-12-22']);
});

test('a comeback note closes the plan, and archived habits are silent', () => {
  const h = createHabit({ name: 'Read', reminders: ['09:00'] }, TODAY);
  const plan = planReminders(stateWith(h), at(6), 14);
  assert.equal(plan.at(-1)?.type, 'comeback');
  assert.equal(planReminders(stateWith({ ...h, archived: true }), at(6), 14).length, 0);
});

test('version comparison for the updater', () => {
  assert.deepEqual(parseVersion('v1.2.3'), [1, 2, 3]);
  assert.deepEqual(parseVersion('2.0'), [2, 0, 0]);
  assert.equal(parseVersion('latest'), null);
  assert.ok(isNewer('v0.2.0', '0.1.9'));
  assert.ok(isNewer('v1.10.0', '1.9.9'));
  assert.ok(!isNewer('v0.1.0', '0.1.0'));
  assert.ok(!isNewer('v0.0.9', '0.1.0'));
  assert.ok(!isNewer('nightly', '0.1.0'));
});

test('release notes: GitHub markdown becomes plain bullet points', () => {
  const body = "## What's Changed\r\n* Choose the amount per check-in (v0.4.0) by @anandtr2006 in https://github.com/anandtr2006/sheelam/pull/4\r\n* Liquid glass look (#3) by @someone in https://github.com/x/y/pull/3\r\n\r\n\r\n**Full Changelog**: https://github.com/anandtr2006/sheelam/compare/v0.3.0...v0.4.0";
  assert.equal(cleanNotes(body), '• Choose the amount per check-in\n• Liquid glass look');
  assert.equal(cleanNotes(''), '');
  assert.equal(cleanNotes('Fixed **the** [updater](https://x.y)'), 'Fixed the updater');
});
