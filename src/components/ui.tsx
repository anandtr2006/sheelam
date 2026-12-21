// Small shared building blocks so every screen looks the same.
import React from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { useTheme } from '../lib/theme';

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.card, borderColor: t.border }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <Text style={[styles.section, { color: t.muted }]}>{children}</Text>;
}

export function Button({ title, onPress, kind = 'primary', color, disabled }: {
  title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; color?: string; disabled?: boolean;
}) {
  const t = useTheme();
  const bg = kind === 'primary' ? color ?? t.accent : 'transparent';
  const fg = kind === 'primary' ? '#fff' : kind === 'danger' ? t.danger : color ?? t.accent;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, {
        backgroundColor: bg,
        borderColor: kind === 'primary' ? bg : kind === 'danger' ? t.danger : t.border,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
      }]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color }: { label: string; selected: boolean; onPress: () => void; color?: string }) {
  const t = useTheme();
  const c = color ?? t.accent;
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, { borderColor: selected ? c : t.border, backgroundColor: selected ? c : 'transparent' }]}
    >
      <Text style={{ color: selected ? '#fff' : t.text, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string }) {
  const t = useTheme();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={t.muted}
        style={[styles.input, { color: t.text, backgroundColor: t.cardAlt, borderColor: t.border }, style]}
        {...rest}
      />
    </View>
  );
}

export function Row({ title, subtitle, right, onPress }: {
  title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '500' }}>{title}</Text>
        {subtitle ? <Text style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

export function ToggleRow({ title, subtitle, value, onChange }: {
  title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void;
}) {
  const t = useTheme();
  return (
    <Row
      title={title}
      subtitle={subtitle}
      onPress={() => onChange(!value)}
      right={<Switch value={value} onValueChange={onChange} trackColor={{ true: t.accent, false: t.border }} thumbColor="#fff" />}
    />
  );
}

export function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
      <Text style={{ color: color ?? t.text, fontSize: 22, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 12, marginTop: 2, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginTop: 8, marginBottom: 8, marginLeft: 4 },
  button: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', borderWidth: 1 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: { borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
});
