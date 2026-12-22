// Shared building blocks so every screen speaks the same visual language.
import React from 'react';
import {
  Pressable, StyleSheet, Switch, Text, TextInput, View,
  type TextInputProps, type TextProps, type ViewStyle, type StyleProp, type TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, glass, tint, useTheme } from '../lib/theme';
import { Sheen } from './Glass';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

type Variant = 'display' | 'title' | 'heading' | 'body' | 'bodyBold' | 'caption' | 'label' | 'number';

const VARIANTS: Record<Variant, TextStyle> = {
  display: { fontFamily: FONTS.heavy, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  title: { fontFamily: FONTS.heavy, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  heading: { fontFamily: FONTS.bold, fontSize: 16.5, lineHeight: 22 },
  body: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 21 },
  bodyBold: { fontFamily: FONTS.medium, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: FONTS.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: FONTS.bold, fontSize: 11.5, lineHeight: 16, letterSpacing: 1.1, textTransform: 'uppercase' },
  number: { fontFamily: FONTS.heavy, fontSize: 24, lineHeight: 30, letterSpacing: -0.5 },
};

export function Txt({ variant = 'body', color, muted, style, ...rest }: TextProps & {
  variant?: Variant; color?: string; muted?: boolean;
}) {
  const t = useTheme();
  const c = color ?? (muted || variant === 'caption' || variant === 'label' ? t.muted : t.text);
  return <Text {...rest} style={[VARIANTS[variant], { color: c }, style]} />;
}

export function Card({ children, style, padded = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const t = useTheme();
  return (
    <View style={[styles.card, glass(t), { padding: padded ? 18 : 0 }, style]}>
      <Sheen radius={24} />
      {children}
    </View>
  );
}

export function SectionHeader({ title, count, right }: { title: string; count?: number; right?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.section}>
      <Txt variant="label">{title}</Txt>
      {count !== undefined && (
        <View style={[styles.countPill, glass(t, true), { boxShadow: 'none' }]}>
          <Txt variant="caption" style={{ fontFamily: FONTS.bold, fontSize: 11.5 }}>{count}</Txt>
        </View>
      )}
      <View style={{ flex: 1 }} />
      {right}
    </View>
  );
}

export function Button({ title, onPress, kind = 'primary', color, icon, disabled }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  color?: string; icon?: IconName; disabled?: boolean;
}) {
  const t = useTheme();
  const base = color ?? t.accent;
  const bg = kind === 'primary' ? base : kind === 'secondary' ? tint(base, 0.16, t.card) + 'CC' : 'transparent';
  const fg = kind === 'primary' ? (color ? '#fff' : t.onAccent) : kind === 'danger' ? t.danger : kind === 'secondary' ? base : t.muted;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, kind !== 'ghost' && kind !== 'danger' && {
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.18)',
        borderTopColor: 'rgba(255,255,255,0.55)',
        boxShadow: kind === 'primary' ? `0px 8px 22px ${base}55` : 'none',
      }, {
        backgroundColor: bg,
        opacity: disabled ? 0.4 : 1,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      }]}
    >
      {kind === 'primary' && <Sheen radius={18} strength={0.8} />}
      {icon && <Ionicons name={icon} size={19} color={fg} />}
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

/**
 * Round glass button. Pass `flat` when it sits in the native header: the header
 * clips its items to a square, which cuts the soft drop shadow into a box.
 */
export function IconButton({ icon, onPress, size = 44, flat = false }: { icon: IconName; onPress: () => void; size?: number; flat?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [glass(t, true), flat && { boxShadow: 'none' }, {
        width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        opacity: pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.94 : 1 }],
      }]}
    >
      <Sheen radius={size / 2} />
      <Ionicons name={icon} size={20} color={t.text} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, onLongPress, color, icon }: {
  label: string; selected: boolean; onPress: () => void; onLongPress?: () => void; color?: string; icon?: IconName;
}) {
  const t = useTheme();
  const c = color ?? t.accent;
  const fg = selected ? (color ? '#fff' : t.onAccent) : t.text;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.chip, glass(t, selected), { boxShadow: 'none' }, {
        backgroundColor: selected ? c : t.glass,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      }]}
    >
      {icon && <Ionicons name={icon} size={15} color={fg} />}
      <Text style={{ color: fg, fontFamily: FONTS.medium, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string }) {
  const t = useTheme();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 8 }}>
      {label ? <Txt variant="label">{label}</Txt> : null}
      <TextInput
        placeholderTextColor={t.faint}
        selectionColor={t.accent}
        style={[styles.input, glass(t), { boxShadow: 'none', color: t.text, fontFamily: FONTS.medium }, style]}
        {...rest}
      />
    </View>
  );
}

/** A tinted square with an icon, used at the start of rows. */
export function IconTile({ icon, color, size = 36 }: { icon: IconName; color: string; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: tint(color, t.dark ? 0.22 : 0.16, t.card), alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={size * 0.52} color={color} />
    </View>
  );
}

export function Row({ title, subtitle, icon, iconColor, right, onPress, chevron }: {
  title: string; subtitle?: string; icon?: IconName; iconColor?: string; right?: React.ReactNode;
  onPress?: () => void; chevron?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}>
      {icon && <IconTile icon={icon} color={iconColor ?? t.accent} />}
      <View style={{ flex: 1 }}>
        <Txt variant="bodyBold">{title}</Txt>
        {subtitle ? <Txt variant="caption" style={{ marginTop: 1 }}>{subtitle}</Txt> : null}
      </View>
      {right}
      {chevron && <Ionicons name="chevron-forward" size={18} color={t.faint} />}
    </Pressable>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.border, marginLeft: 48 }} />;
}

export function ToggleRow({ title, subtitle, icon, iconColor, value, onChange }: {
  title: string; subtitle?: string; icon?: IconName; iconColor?: string; value: boolean; onChange: (v: boolean) => void;
}) {
  const t = useTheme();
  return (
    <Row
      title={title}
      subtitle={subtitle}
      icon={icon}
      iconColor={iconColor}
      onPress={() => onChange(!value)}
      right={(
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ true: iconColor ?? t.accent, false: t.empty }}
          thumbColor="#fff"
        />
      )}
    />
  );
}

/** A number with a label and an icon, for stat grids. */
export function StatTile({ icon, label, value, color, sub }: { icon: IconName; label: string; value: string; color: string; sub?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.statTile, glass(t)]}>
      <Sheen radius={22} />
      <IconTile icon={icon} color={color} size={34} />
      <Txt variant="number" style={{ marginTop: 12 }}>{value}</Txt>
      <Txt variant="caption">{label}</Txt>
      {sub ? <Txt variant="caption" color={t.faint} style={{ fontSize: 12 }}>{sub}</Txt> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, marginBottom: 2, paddingHorizontal: 4 },
  countPill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  button: { flexDirection: 'row', gap: 8, borderRadius: 18, paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontFamily: FONTS.bold },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 9, paddingHorizontal: 15 },
  input: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 12 },
  statTile: { flex: 1, borderRadius: 22, padding: 16 },
});
