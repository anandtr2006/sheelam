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
      { name: 'Drink water', emoji: '💧', color: '#22A6F2', kind: 'count', target: 8, unit: 'glasses', reminders: ['10:00', '15:00'] },
      { name: 'Walk', emoji: '🚶', color: '#22C55E', kind: 'count', target: 8000, unit: 'steps', reminders: ['18:00'] },
      { name: 'Exercise', emoji: '🏋️', color: '#EF4444', frequency: { type: 'perWeek', times: 4 }, reminders: ['07:00'] },
      { name: 'Yoga', emoji: '🧘', color: '#A855F7', kind: 'count', target: 20, unit: 'min', reminders: ['06:30'] },
      { name: 'Sleep by 11 pm', emoji: '😴', color: '#4F7CFF', reminders: ['22:30'] },
      { name: 'Eat fruit', emoji: '🍎', color: '#F97316' },
      { name: 'No sugar', emoji: '🚫', color: '#EC4899' },
      { name: 'Take vitamins', emoji: '💊', color: '#EAB308', reminders: ['09:00'] },
    ],
  },
  {
    category: 'Mind',
    emoji: '🧠',
    items: [
      { name: 'Meditate', emoji: '🪷', color: '#7C5CFF', kind: 'count', target: 10, unit: 'min', reminders: ['07:00'] },
      { name: 'Read', emoji: '📖', color: '#F59E0B', kind: 'count', target: 20, unit: 'pages', reminders: ['21:30'] },
      { name: 'Journal', emoji: '✍️', color: '#14B8A6', reminders: ['22:00'] },
      { name: 'Gratitude: 3 things', emoji: '🙏', color: '#EAB308' },
      { name: 'Learn a language', emoji: '🗣️', color: '#22A6F2', kind: 'count', target: 15, unit: 'min' },
      { name: 'Pray', emoji: '🕯️', color: '#F97316', reminders: ['06:00'] },
    ],
  },
  {
    category: 'Productivity',
    emoji: '🎯',
    items: [
      { name: 'Plan the day', emoji: '🗓️', color: '#4F7CFF', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] }, reminders: ['08:30'] },
      { name: 'Deep work', emoji: '🎧', color: '#7C5CFF', kind: 'count', target: 2, unit: 'hours', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } },
      { name: 'Inbox zero', emoji: '📥', color: '#14B8A6', frequency: { type: 'weekdays', days: [1, 2, 3, 4, 5] } },
      { name: 'No phone in bed', emoji: '📵', color: '#EF4444' },
      { name: 'Weekly review', emoji: '🔁', color: '#A855F7', frequency: { type: 'weekdays', days: [0] }, reminders: ['18:00'] },
    ],
  },
  {
    category: 'Life',
    emoji: '🌿',
    items: [
      { name: 'Call family', emoji: '📞', color: '#22C55E', frequency: { type: 'perWeek', times: 2 } },
      { name: 'Tidy up', emoji: '🧹', color: '#84CC16', kind: 'count', target: 10, unit: 'min' },
      { name: 'Save money', emoji: '💰', color: '#EAB308' },
      { name: 'Water the plants', emoji: '🪴', color: '#14B8A6', frequency: { type: 'interval', every: 3 }, reminders: ['08:00'] },
      { name: 'Cook at home', emoji: '🍳', color: '#F97316', frequency: { type: 'perWeek', times: 5 } },
    ],
  },
];

export const CATEGORIES = [...TEMPLATES.map((t) => t.category), 'Other'];

export const EMOJIS = [
  '✨', '💧', '🚶', '🏃', '🏋️', '🧘', '🚴', '🏊', '😴', '🍎', '🥗', '💊', '🚫', '🚭',
  '🪷', '📖', '✍️', '🙏', '🗣️', '🎧', '🎸', '🎨', '📷', '💻', '🗓️', '📥', '📵', '🔁',
  '📞', '🧹', '💰', '🪴', '🍳', '☀️', '🌙', '🧠', '❤️', '🦷', '🐶', '🌿', '🕯️', '🎯',
];
