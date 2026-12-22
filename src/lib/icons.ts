// Habit icons are either an emoji ("📚") or a Lucide icon stored as "lucide:BookOpen".
// Pure, so node --test can run it.

export const LUCIDE_PREFIX = 'lucide:';

export function isLucide(icon: string): boolean {
  return icon.startsWith(LUCIDE_PREFIX);
}

export function lucideName(icon: string): string {
  return icon.slice(LUCIDE_PREFIX.length);
}

export function lucideIcon(name: string): string {
  return LUCIDE_PREFIX + name;
}

/** Text to put before a habit's name in notifications and plain text: the emoji, or nothing. */
export function iconText(icon: string): string {
  return isLucide(icon) ? '' : icon;
}

/** "BookOpenText" → ["book", "open", "text"] */
export function nameWords(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Extra words people search for that Lucide's names don't contain. */
const SYNONYMS: Record<string, string[]> = {
  read: ['book', 'library'], reading: ['book', 'library'], study: ['graduation', 'book', 'brain', 'school'],
  water: ['droplet', 'glass'], drink: ['glass', 'cup', 'droplet'], run: ['running', 'footprints'], running: ['running'],
  walk: ['walking', 'footprints'], gym: ['dumbbell', 'biceps'], workout: ['dumbbell', 'biceps', 'activity'], exercise: ['dumbbell', 'activity'],
  sleep: ['bed', 'moon'], meditate: ['flower', 'leaf', 'wind'], yoga: ['person', 'arms'], cycle: ['cycling', 'bike'], swim: ['swimming', 'waves'],
  music: ['audio', 'guitar', 'piano', 'headphones', 'disc'], code: ['code', 'laptop', 'terminal'], money: ['piggy', 'wallet', 'coins', 'banknote'],
  save: ['piggy', 'wallet'], pray: ['hand', 'heart'], food: ['utensils', 'salad', 'apple'], eat: ['utensils', 'salad', 'apple'],
  medicine: ['pill'], vitamin: ['pill'], clean: ['brush', 'spray', 'sparkles'], phone: ['smartphone', 'phone'], family: ['users'],
  rubik: ['puzzle', 'dices', 'box'], rubiks: ['puzzle', 'dices', 'box'], cube: ['box', 'dices', 'puzzle'], journal: ['notebook', 'pen'],
  write: ['pen', 'notebook', 'pencil'], quit: ['off', 'ban'], smoke: ['cigarette'], weight: ['scale'], focus: ['target', 'timer'],
};

/**
 * Lucide icon names matching every typed word (prefix match on the words of the
 * name, plus a few synonyms), best matches first.
 */
export function searchLucide(query: string, names: readonly string[], limit = 48): string[] {
  const terms = query.toLowerCase().replace(/[’'`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  if (terms.length === 0) return [];
  const scored: { name: string; score: number }[] = [];
  for (const name of names) {
    const words = nameWords(name);
    let score = 0;
    let all = true;
    for (const term of terms) {
      const alts = [term, ...Object.entries(SYNONYMS).filter(([k]) => k === term || (term.length >= 3 && k.startsWith(term))).flatMap(([, v]) => v)];
      let best = 0;
      for (const alt of alts) {
        const direct = alt === term;
        if (words.includes(alt)) best = Math.max(best, direct ? 4 : 2);
        else if (alt.length >= 2 && words.some((w) => w.startsWith(alt))) best = Math.max(best, direct ? 3 : 1);
      }
      if (best === 0) { all = false; break; }
      score += best;
    }
    if (all) scored.push({ name, score: score * 10 - words.length });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.name);
}

/** Lucide icons shown before any search, grouped like the emoji tabs. */
export const LUCIDE_PICKS: string[] = [
  'BookOpen', 'Book', 'Library', 'GraduationCap', 'Brain', 'NotebookPen', 'PenLine', 'Languages', 'Code', 'Laptop',
  'Droplet', 'GlassWater', 'CupSoda', 'Coffee', 'Apple', 'Carrot', 'Salad', 'Utensils', 'Pill', 'Stethoscope',
  'Bed', 'Moon', 'Sun', 'Sunrise', 'CigaretteOff', 'Wine', 'Candy', 'Scale',
  'Footprints', 'PersonRunning', 'PersonWalking', 'PersonCycling', 'PersonSwimming', 'Dumbbell', 'BicepsFlexed', 'Activity', 'HeartPulse', 'Mountain',
  'Flower', 'Leaf', 'Sprout', 'TreePine', 'Wind', 'Feather', 'Heart', 'HandHeart', 'FaceSlightlySmiling', 'Sparkles',
  'Target', 'Timer', 'AlarmClock', 'Hourglass', 'CalendarCheck', 'ListTodo', 'CircleCheck', 'Mail', 'Briefcase', 'ChartLine',
  'Headphones', 'Guitar', 'Piano', 'AudioLines', 'Palette', 'Camera', 'Puzzle', 'Dices', 'Gamepad2', 'Clapperboard',
  'Phone', 'PhoneOff', 'Smartphone', 'Users', 'Dog', 'Cat', 'House', 'ShoppingCart', 'PiggyBank', 'Wallet', 'Car', 'Plane',
  'Bath', 'ShowerHead', 'Brush', 'Flame', 'Star', 'Zap', 'Trophy',
];

/** Lucide stand-ins for common habit emojis, used where only an icon fits (the widget). */
export const EMOJI_TO_LUCIDE: Record<string, string> = {
  '📚': 'Library', '📖': 'BookOpen', '📕': 'Book', '📗': 'Book', '📘': 'Book', '📙': 'Book', '📓': 'Notebook', '📝': 'NotebookPen',
  '✏️': 'Pencil', '🖊️': 'PenLine', '✍️': 'PenLine', '🎓': 'GraduationCap', '🧠': 'Brain', '🗣️': 'Languages', '🔤': 'Languages',
  '🌍': 'Globe', '💻': 'Laptop', '⌨️': 'Keyboard', '🎹': 'Piano', '🎸': 'Guitar', '🎨': 'Palette', '📷': 'Camera', '♟️': 'Crown',
  '🧩': 'Puzzle', '🎲': 'Dices', '💧': 'Droplet', '🥤': 'CupSoda', '🍵': 'Coffee', '☕': 'Coffee', '🍎': 'Apple', '🥦': 'Salad',
  '🥗': 'Salad', '🍳': 'CookingPot', '🥛': 'Milk', '💊': 'Pill', '🩺': 'Stethoscope', '🦷': 'Smile', '🪥': 'Brush', '😴': 'Bed',
  '🛌': 'Bed', '🌙': 'Moon', '☀️': 'Sun', '🚭': 'CigaretteOff', '🚫': 'Ban', '🍺': 'Beer', '🍬': 'Candy', '⚖️': 'Scale',
  '🏃': 'PersonRunning', '🚶': 'PersonWalking', '🧘': 'Flower2', '🏋️': 'Dumbbell', '💪': 'BicepsFlexed', '🚴': 'PersonCycling',
  '🏊': 'PersonSwimming', '🥾': 'Footprints', '⛰️': 'Mountain', '🪷': 'Flower2', '🙏': 'HandHeart', '❤️': 'Heart', '😊': 'Smile',
  '🌸': 'Flower', '🍃': 'Leaf', '🌱': 'Sprout', '🔥': 'Flame', '⭐': 'Star', '🌟': 'Star', '✨': 'Sparkles', '🎯': 'Target',
  '🗓️': 'CalendarCheck', '✅': 'CircleCheck', '📧': 'Mail', '💼': 'Briefcase', '📈': 'ChartLine', '⏰': 'AlarmClock',
  '⏳': 'Hourglass', '🎧': 'Headphones', '🧹': 'Brush', '📵': 'PhoneOff', '💡': 'Lightbulb', '📞': 'Phone', '🐶': 'Dog',
  '🐱': 'Cat', '🪴': 'Sprout', '🌻': 'Flower', '🛒': 'ShoppingCart', '💰': 'PiggyBank', '🏦': 'Landmark', '🚗': 'Car',
  '🏠': 'House', '✈️': 'Plane', '🎮': 'Gamepad2', '🎬': 'Clapperboard', '🎵': 'AudioLines', '🍽️': 'Utensils',
};

/** The Lucide icon to draw for a habit icon, or null to show the emoji itself. */
export function widgetLucide(icon: string): string | null {
  if (isLucide(icon)) return lucideName(icon);
  return EMOJI_TO_LUCIDE[icon] ?? null;
}
