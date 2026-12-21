import type { HabitInput } from './habits';

export interface TemplateGroup {
  category: string;
  emoji: string;
  items: HabitInput[];
}

/** Ready-made habits to start from. Every field can be changed after picking one. */
export const TEMPLATES: TemplateGroup[] = [
  {
    category: 'Health',
    emoji: '💪',
    items: [
      { name: 'Drink water', emoji: '💧', color: '#38BDF8', kind: 'count', target: 8, unit: 'glasses', reminders: ['10:00', '15:00'] },
      { name: 'Walk', emoji: '🚶', color: '#5CD67B', kind: 'count', target: 8000, unit: 'steps', reminders: ['18:00'] },
      { name: 'Exercise', emoji: '🏋️', color: '#FF6B7D', frequency: { type: 'perWeek', times: 4 }, reminders: ['07:00'] },
      { name: 'Yoga', emoji: '🧘', color: '#A78BFA', kind: 'count', target: 20, unit: 'min', reminders: ['06:30'] },
      { name: 'Sleep by 11 pm', emoji: '😴', color: '#6C9EFF', reminders: ['22:30'] },
      { name: 'Eat fruit', emoji: '🍎', color: '#FF8A4C' },
      { name: 'No sugar', emoji: '🚫', color: '#E879B9' },
      { name: 'Take vitamins', emoji: '💊', color: '#F5B40A', reminders: ['09:00'] },
    ],
  },
  {
    category: 'Mind',
    emoji: '🧠',
    items: [
      { name: 'Meditate', emoji: '🪷', color: '#A78BFA', kind: 'count', target: 10, unit: 'min', reminders: ['07:00'] },
      { name: 'Read', emoji: '📚', color: '#F5B40A', kind: 'count', target: 20, unit: 'pages', reminders: ['21:30'] },
      { name: 'Journal', emoji: '✍️', color: '#2DD4BF', reminders: ['22:00'] },
      { name: 'Gratitude: 3 things', emoji: '🙏', color: '#F5B40A' },
      { name: 'Learn a language', emoji: '🗣️', color: '#38BDF8', kind: 'count', target: 15, unit: 'min' },
      { name: 'Pray', emoji: '🕯️', color: '#FF8A4C', reminders: ['06:00'] },
    ],
  },
  {
    category: 'Productivity',
    emoji: '🎯',
    items: [
      { name: 'Plan the day', emoji: '🗓️', color: '#6C9EFF', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] }, reminders: ['08:30'] },
      { name: 'Deep work', emoji: '🎧', color: '#A78BFA', kind: 'count', target: 2, unit: 'hours', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } },
      { name: 'Inbox zero', emoji: '📥', color: '#2DD4BF', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } },
      { name: 'No phone in bed', emoji: '📵', color: '#FF6B7D' },
      { name: 'Weekly review', emoji: '🔁', color: '#A78BFA', frequency: { type: 'weekdays', days: [0] }, reminders: ['18:00'] },
    ],
  },
  {
    category: 'Life',
    emoji: '🌿',
    items: [
      { name: 'Call family', emoji: '📞', color: '#5CD67B', frequency: { type: 'perWeek', times: 2 } },
      { name: 'Tidy up', emoji: '🧹', color: '#A3D65C', kind: 'count', target: 10, unit: 'min' },
      { name: 'Save money', emoji: '💰', color: '#F5B40A' },
      { name: 'Water the plants', emoji: '🪴', color: '#2DD4BF', frequency: { type: 'interval', every: 3 }, reminders: ['08:00'] },
      { name: 'Cook at home', emoji: '🍳', color: '#FF8A4C', frequency: { type: 'perWeek', times: 5 } },
    ],
  },
];

export const CATEGORIES = [...TEMPLATES.map((t) => t.category), 'Other'];

/** Icon choices, grouped like a phone's emoji keyboard. Any emoji can also be typed in. */
export const EMOJI_GROUPS: { name: string; emojis: string[] }[] = [
  { name: 'Popular', emojis: ['✨', '📚', '📖', '💧', '🏃', '🧘', '💪', '😴', '🍎', '✍️', '🙏', '🎯', '💊', '🚶', '🪷', '🌱'] },
  { name: 'Learning', emojis: ['📚', '📖', '📕', '📗', '📘', '📙', '📓', '📝', '✏️', '🖊️', '🎓', '🧠', '🔤', '🗣️', '🌍', '💻', '⌨️', '🧮', '🔬', '🎹', '🎸', '🎻', '🥁', '🎨', '📷', '♟️'] },
  { name: 'Health', emojis: ['💧', '🥤', '🍵', '☕', '🍎', '🥑', '🥦', '🥗', '🍳', '🥛', '💊', '🩺', '🦷', '🪥', '🧴', '😴', '🛌', '🌙', '☀️', '🚭', '🚫', '🍺', '🍬', '⚖️'] },
  { name: 'Fitness', emojis: ['🏃', '🚶', '🧘', '🏋️', '💪', '🚴', '🏊', '🤸', '🧗', '⛹️', '🏸', '🎾', '⚽', '🏏', '🥾', '🛹', '🥊', '🤾', '🏓', '⛰️'] },
  { name: 'Mind', emojis: ['🪷', '🧘', '🙏', '🕯️', '🕉️', '📿', '☮️', '💭', '❤️', '😊', '🌈', '🌸', '🍃', '🌊', '🔥', '⭐', '🌟', '✨'] },
  { name: 'Work', emojis: ['🎯', '🗓️', '✅', '📥', '📧', '💼', '📊', '📈', '⏰', '⏳', '🎧', '🧹', '🗂️', '📌', '🔁', '📵', '💡', '🛠️'] },
  { name: 'Life', emojis: ['📞', '👨‍👩‍👧', '🫶', '🐶', '🐱', '🪴', '🌻', '🧺', '🧽', '🛒', '💰', '🏦', '🚗', '🏠', '🎁', '✈️', '🎮', '🎬', '🎵', '🍽️'] },
];

export const EMOJIS = [...new Set(EMOJI_GROUPS.flatMap((g) => g.emojis))];

/** Keep only the first emoji the person typed (with its skin tone or ZWJ parts), or null. */
export function firstEmoji(input: string): string | null {
  const cps = Array.from(input.trim());
  if (cps.length === 0) return null;
  const first = cps[0];
  const code = first.codePointAt(0) ?? 0;
  if (code < 0x2000) return null; // letters, digits, punctuation
  let out = first;
  for (let i = 1; i < cps.length; i++) {
    const c = cps[i].codePointAt(0) ?? 0;
    const joiner = c === 0x200d;
    const modifier = c === 0xfe0f || c === 0x20e3 || (c >= 0x1f3fb && c <= 0x1f3ff) || (c >= 0xe0020 && c <= 0xe007f);
    const flagPair = code >= 0x1f1e6 && code <= 0x1f1ff && i === 1 && c >= 0x1f1e6 && c <= 0x1f1ff;
    if (joiner && i + 1 < cps.length) {
      out += cps[i] + cps[i + 1];
      i++;
    } else if (modifier || flagPair) {
      out += cps[i];
    } else {
      break;
    }
  }
  return out;
}
