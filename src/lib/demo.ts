// Sample habits used only by the browser preview (?demo in the URL), so
// screenshots of the design have something to show. Never used on a phone.
import type { AppState } from './types';
import { createHabit, emptyState, setSkipped, setValue, toggle } from './habits';
import { addDays, today } from './dates';

export function demoState(theme: 'light' | 'dark'): AppState {
  const t = today();
  const start = addDays(t, -60);
  const seeded = (n: number) => Math.abs(Math.sin(n * 9301 + 49297)) % 1;
  const fill = (h: ReturnType<typeof createHabit>, rate: number, salt: number, skipToday = false) => {
    let out = h;
    for (let i = 60; i >= 1; i--) {
      const k = addDays(t, -i);
      if (seeded(i * salt) < rate) out = h.kind === 'count' ? setValue(out, k, h.target, t) : toggle(out, k, t);
    }
    return skipToday ? out : out;
  };
  let read = fill(createHabit({ name: 'Read', emoji: '📚', color: '#F5B40A', kind: 'count', target: 20, unit: 'pages', reminders: ['21:30'] }, start, 0), 0.85, 3);
  read = setValue(read, t, 12, t);
  const water = setValue(fill(createHabit({ name: 'Drink water', emoji: '💧', color: '#38BDF8', kind: 'count', target: 8, unit: 'glasses' }, start, 1), 0.9, 5), t, 5, t);
  const med = toggle(fill(createHabit({ name: 'Meditate', emoji: '🪷', color: '#A78BFA', motivation: 'A calm mind makes better days' }, start, 2), 0.75, 7), t, t);
  const walk = fill(createHabit({ name: 'Morning walk', emoji: '🚶', color: '#5CD67B', reminders: ['07:00'] }, start, 3), 0.7, 11);
  const gym = fill(createHabit({ name: 'Gym', emoji: 'lucide:Dumbbell', color: '#FF6B7D', frequency: { type: 'perWeek', times: 3 } }, start, 4), 0.45, 13);
  const journal = toggle(fill(createHabit({ name: 'Journal', emoji: '✍️', color: '#2DD4BF' }, start, 5), 0.6, 17), t, t);
  let plants = createHabit({ name: 'Water the plants', emoji: '🪴', color: '#A3D65C', frequency: { type: 'interval', every: 3 } }, addDays(t, -2), 6);
  plants = setSkipped(plants, addDays(t, -2), false, t);
  const s = emptyState();
  const named = [read, water, med, walk, gym, journal, plants].map((h, i) => ({ ...h, id: `demo-${i}`, order: i }));
  return { ...s, habits: named, settings: { ...s.settings, theme, name: 'Anand' } };
}
