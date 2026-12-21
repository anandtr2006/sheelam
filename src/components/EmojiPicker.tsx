// Pick a habit icon: any emoji from the phone's keyboard, or one from the grouped list.
import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EMOJI_GROUPS, firstEmoji } from '../lib/templates';
import { FONTS, tint, useTheme } from '../lib/theme';
import { Chip, Txt } from './ui';
import { Sheen } from './Glass';

export function EmojiPicker({ value, color, onPick, onClose }: {
  value: string; color: string; onPick: (e: string) => void; onClose: () => void;
}) {
  const t = useTheme();
  const [group, setGroup] = useState(0);
  const [typed, setTyped] = useState('');
  const [hint, setHint] = useState<string | null>(null);

  const onType = (text: string) => {
    setTyped(text);
    const e = firstEmoji(text);
    if (e) {
      onPick(e);
      onClose();
    } else if (text.trim()) {
      setHint('That isn’t an emoji. Switch your keyboard to emoji (the 😊 key).');
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { backgroundColor: t.sheet, borderWidth: 1, borderColor: t.glassBorder, borderTopColor: t.glassEdge }]}>
          <Sheen radius={30} strength={0.7} />
          <View style={[styles.handle, { backgroundColor: t.empty }]} />
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <Txt variant="title" style={{ flex: 1 }}>Choose an icon</Txt>
            <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={24} color={t.muted} /></Pressable>
          </View>

          <View style={[styles.typeRow, { backgroundColor: t.cardAlt }]}>
            <View style={[styles.current, { backgroundColor: tint(color, 0.22, t.card) }]}>
              <Text style={{ fontSize: 26 }}>{value}</Text>
            </View>
            <TextInput
              value={typed}
              onChangeText={onType}
              placeholder="Type any emoji from your keyboard"
              placeholderTextColor={t.faint}
              selectionColor={t.accent}
              style={{ flex: 1, color: t.text, fontFamily: FONTS.medium, fontSize: 15, paddingVertical: 10 }}
            />
            <Ionicons name="happy-outline" size={22} color={t.muted} />
          </View>
          {hint ? <Txt variant="caption" color={t.danger} style={{ marginTop: 6 }}>{hint}</Txt> : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 14 }}>
            {EMOJI_GROUPS.map((g, i) => (
              <Chip key={g.name} label={g.name} selected={i === group} onPress={() => setGroup(i)} />
            ))}
          </ScrollView>

          <ScrollView style={{ maxHeight: 300 }} contentContainerStyle={styles.grid}>
            {EMOJI_GROUPS[group].emojis.map((e) => (
              <Pressable
                key={e}
                onPress={() => { onPick(e); onClose(); }}
                style={({ pressed }) => [styles.cell, {
                  backgroundColor: e === value ? tint(color, 0.3, t.card) : pressed ? t.cardAlt : 'transparent',
                }]}
              >
                <Text style={{ fontSize: 30 }}>{e}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 20, paddingBottom: 34 },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, marginBottom: 14 },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingLeft: 8, paddingRight: 14 },
  current: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 4 },
  cell: { width: '15.5%', aspectRatio: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
