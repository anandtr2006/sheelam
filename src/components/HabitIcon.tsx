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

/** `size` is the emoji font size; Lucide icons are drawn a little smaller to match visually. */
export function HabitIcon({ icon, size, color }: { icon: string; size: number; color: string }) {
  if (isLucide(icon)) return <LucideGlyph name={lucideName(icon)} size={Math.round(size * 0.95)} color={color} />;
  return <Text style={{ fontSize: size }}>{icon}</Text>;
}
