import { useColorScheme } from 'react-native';
import { useAppState } from './store';

export const HABIT_COLORS = [
  '#7C5CFF', '#4F7CFF', '#22A6F2', '#14B8A6', '#22C55E', '#84CC16',
  '#EAB308', '#F59E0B', '#F97316', '#EF4444', '#EC4899', '#A855F7',
];

const dark = {
  dark: true,
  bg: '#0E0E14',
  card: '#191922',
  cardAlt: '#22222D',
  text: '#F3F3F8',
  muted: '#8D8D9C',
  border: '#2B2B38',
  accent: '#7C5CFF',
  danger: '#FF5C6C',
  empty: '#262631',
};

const light: typeof dark = {
  dark: false,
  bg: '#F6F5FA',
  card: '#FFFFFF',
  cardAlt: '#EFEDF6',
  text: '#16161D',
  muted: '#6C6C7A',
  border: '#E5E3EE',
  accent: '#6A48F5',
  danger: '#E5394B',
  empty: '#E9E7F1',
};

export type Theme = typeof dark;

export function useTheme(): Theme {
  const system = useColorScheme();
  const pref = useAppState().settings.theme;
  const mode = pref === 'system' ? (system === 'light' ? 'light' : 'dark') : pref;
  return mode === 'light' ? light : dark;
}

/** Mix a hex colour with the background for soft tints (0 = bg, 1 = colour). */
export function tint(hex: string, amount: number, bg: string): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(hex);
  const [r2, g2, b2] = p(bg);
  const mix = (a: number, b: number) => Math.round(b + (a - b) * amount).toString(16).padStart(2, '0');
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`;
}
