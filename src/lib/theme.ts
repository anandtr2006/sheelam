// Sheelam's look: the deep teal, warm amber and leaf green of the app icon.
import { useColorScheme } from 'react-native';
import { useAppState } from './store';

/** Habit colours, chosen to sit well on both the teal and the cream backgrounds. */
export const HABIT_COLORS = [
  '#F5B40A', // amber
  '#FF8A4C', // tangerine
  '#FF6B7D', // coral
  '#E879B9', // orchid
  '#A78BFA', // lavender
  '#6C9EFF', // sky
  '#38BDF8', // lagoon
  '#2DD4BF', // sea glass
  '#5CD67B', // leaf
  '#A3D65C', // lime
  '#E9C46A', // sand
  '#94A3B8', // slate
];

export const FONTS = {
  regular: 'PlusJakartaSans_500Medium',
  medium: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  heavy: 'PlusJakartaSans_800ExtraBold',
};

const dark = {
  dark: true,
  bg: '#03252A',
  bgDeep: '#021B1F',
  card: '#0A343A',
  cardAlt: '#104249',
  raised: '#145058',
  text: '#F1F7F5',
  muted: '#8CADA9',
  faint: '#5D817D',
  border: 'rgba(255,255,255,0.07)',
  accent: '#F5B40A',
  onAccent: '#2A1D00',
  leaf: '#6EDB7E',
  danger: '#FF7A7A',
  empty: '#15464D',
  heroFrom: '#0E4A51',
  heroTo: '#06313A',
  tabBar: '#062C31',
  shadow: '#000000',
};

const light: typeof dark = {
  dark: false,
  bg: '#F6F2E9',
  bgDeep: '#EDE7DA',
  card: '#FFFFFF',
  cardAlt: '#F3EEE3',
  raised: '#FFFFFF',
  text: '#0A2F33',
  muted: '#5F7774',
  faint: '#97A8A5',
  border: 'rgba(10,47,51,0.08)',
  accent: '#E9A800',
  onAccent: '#2A1D00',
  leaf: '#34B15A',
  danger: '#E5484D',
  empty: '#EAE3D3',
  heroFrom: '#0E4A51',
  heroTo: '#06313A',
  tabBar: '#FFFFFF',
  shadow: '#4A3B12',
};

export type Theme = typeof dark;

export function useTheme(): Theme {
  const system = useColorScheme();
  const pref = useAppState().settings.theme;
  const mode = pref === 'system' ? (system === 'light' ? 'light' : 'dark') : pref;
  return mode === 'light' ? light : dark;
}

/** Mix a hex colour with another (0 = base, 1 = colour) for soft tints. */
export function tint(hex: string, amount: number, base: string): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  if (!base.startsWith('#') || base.length !== 7) base = '#000000';
  const [r1, g1, b1] = p(hex);
  const [r2, g2, b2] = p(base);
  const mix = (a: number, b: number) => Math.round(b + (a - b) * amount).toString(16).padStart(2, '0');
  return `#${mix(r1, r2)}${mix(g1, g2)}${mix(b1, b2)}`;
}

/** Soft drop shadow that reads on both themes. */
export function shadow(t: Theme, level: 1 | 2 = 1) {
  return {
    shadowColor: t.shadow,
    shadowOpacity: t.dark ? 0.35 : 0.08 * level,
    shadowRadius: 10 * level,
    shadowOffset: { width: 0, height: 4 * level },
    elevation: t.dark ? 0 : 2 * level,
  };
}
