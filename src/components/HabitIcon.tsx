// Draws a habit's icon: an emoji, or a Lucide icon in the habit's colour.
import React from 'react';
import { Text } from 'react-native';
import * as Lucide from 'lucide-react-native/icons';
import { isLucide, lucideName } from '../lib/icons';

type IconComponent = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
const ICONS = Lucide as unknown as Record<string, IconComponent>;

/** Every Lucide icon name bundled with the app. */
export const LUCIDE_NAMES: string[] = Object.keys(ICONS).filter((k) => /^[A-Z]/.test(k) && ICONS[k] != null);

export function lucideExists(name: string): boolean {
  return !!ICONS[name];
}

export function LucideGlyph({ name, size, color }: { name: string; size: number; color: string }) {
  const Icon = ICONS[name] ?? ICONS.Sparkles;
  return Icon ? <Icon size={size} color={color} strokeWidth={2} /> : null;
}

/**
 * `size` is the base size for the tile it sits in. Both kinds are drawn large so
 * they fill most of their tile: Lucide icons have built-in padding, so they get a
 * bit more.
 */
export function HabitIcon({ icon, size, color }: { icon: string; size: number; color: string }) {
  if (isLucide(icon)) return <LucideGlyph name={lucideName(icon)} size={Math.round(size * 1.3)} color={color} />;
  const fontSize = Math.round(size * 1.25);
  return (
    <Text style={{ fontSize, lineHeight: Math.round(fontSize * 1.18), textAlign: 'center', includeFontPadding: false }} allowFontScaling={false}>
      {icon}
    </Text>
  );
}
