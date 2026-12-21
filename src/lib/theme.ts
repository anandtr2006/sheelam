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

export type Theme = {
  dark: boolean;
  aurora: string[];
  auroraAlpha: number[];
} & { [K in Exclude<keyof typeof darkBase, 'dark' | 'aurora' | 'auroraAlpha'>]: string };

const darkBase = {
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
  heroFrom: 'rgba(24,120,128,0.55)',
  heroTo: 'rgba(6,49,58,0.35)',
  tabBar: '#062C31',
  shadow: '#000000',
  // Liquid glass: see-through surfaces with a bright rim and a soft sheen.
  glass: 'rgba(255,255,255,0.065)',
  glassStrong: 'rgba(255,255,255,0.12)',
  glassBorder: 'rgba(255,255,255,0.12)',
  glassEdge: 'rgba(255,255,255,0.34)',
  sheen: 'rgba(255,255,255,0.11)',
  bar: 'rgba(9,52,58,0.9)',
  sheet: 'rgba(12,56,62,0.97)',
  glassShadow: '0px 10px 30px rgba(0,0,0,0.28)',
  aurora: ['#13A3A0', '#F5B40A', '#4ADE80', '#3B82F6'],
  auroraAlpha: [0.55, 0.22, 0.26, 0.3],
};
const dark: Theme = darkBase;

const light: Theme = {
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
  heroFrom: 'rgba(14,90,98,0.94)',
  heroTo: 'rgba(6,49,58,0.9)',
  tabBar: '#FFFFFF',
  shadow: '#4A3B12',
  glass: 'rgba(255,255,255,0.58)',
  glassStrong: 'rgba(255,255,255,0.78)',
  glassBorder: 'rgba(255,255,255,0.75)',
  glassEdge: 'rgba(255,255,255,1)',
  sheen: 'rgba(255,255,255,0.55)',
  bar: 'rgba(255,255,255,0.86)',
  sheet: 'rgba(252,250,245,0.98)',
  glassShadow: '0px 8px 24px rgba(74,59,18,0.10)',
  aurora: ['#2DD4BF', '#F5B40A', '#86EFAC', '#93C5FD'],
  auroraAlpha: [0.45, 0.35, 0.4, 0.4],
};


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

/** The see-through card surface used across the app. */
export function glass(t: Theme, strong = false) {
  return {
    backgroundColor: strong ? t.glassStrong : t.glass,
    borderWidth: 1,
    borderColor: t.glassBorder,
    borderTopColor: t.glassEdge,
    boxShadow: t.glassShadow,
  } as const;
}
