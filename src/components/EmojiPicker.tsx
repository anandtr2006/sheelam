// Pick a habit icon: search by word ("book", "cube"), type any emoji from the
// phone's keyboard, or tap one from the grouped list.
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EMOJI_GROUPS, firstEmoji } from '../lib/templates';
import { searchEmoji } from '../lib/emojiSearch';
import { FONTS, tint, useTheme } from '../lib/theme';
import { useKeyboardHeight } from '../lib/useKeyboardHeight';
import { Chip, Txt } from './ui';
import { Sheet } from './Sheet';

export function EmojiPicker({ value, color, onPick, onClose }: {
  value: string; color: string; onPick: (e: string) => void; onClose: () => void;
}) {
  const t = useTheme();
  const { height } = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const [group, setGroup] = useState(0);
  const [query, setQuery] = useState('');

  const onType = (text: string) => {
    const e = firstEmoji(text);
    if (e) {
      onPick(e);
      onClose();
      return;
    }
    setQuery(text);
  };

  const searching = query.trim().length > 0;
  const results = searching ? searchEmoji(query) : EMOJI_GROUPS[group].emojis;
  // Leave room for the title, search field and (when not searching) the group chips.
  const gridMax = keyboard > 0 ? Math.max(140, height - keyboard - (searching ? 260 : 320)) : 300;

  const pick = (e: string) => {
    onPick(e);
    onClose();
  };

  return (
    <Sheet onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <Txt variant="title" style={{ flex: 1 }}>Choose an icon</Txt>
        <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={24} color={t.muted} /></Pressable>
      </View>

      <View style={[styles.typeRow, { backgroundColor: t.cardAlt }]}>
        <View style={[styles.current, { backgroundColor: tint(color, 0.22, t.card) }]}>
          <Text style={{ fontSize: 26 }}>{value}</Text>
        </View>
        <TextInput
          value={query}
          onChangeText={onType}
          placeholder="Search (book, run, cube) or type an emoji"
          placeholderTextColor={t.faint}
          selectionColor={t.accent}
          autoCorrect={false}
          returnKeyType="search"
          style={{ flex: 1, color: t.text, fontFamily: FONTS.medium, fontSize: 15, paddingVertical: 10 }}
        />
        {searching ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10}><Ionicons name="close-circle" size={20} color={t.muted} /></Pressable>
        ) : (
          <Ionicons name="search" size={20} color={t.muted} />
        )}
      </View>

      {searching ? (
        <Txt variant="caption" style={{ marginTop: 10, marginBottom: 6 }}>
          {results.length > 0
            ? `Matches for “${query.trim()}”`
            : 'No match. Try another word, or tap the 😊 key on your keyboard and pick any emoji.'}
        </Txt>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingVertical: 14 }}>
          {EMOJI_GROUPS.map((g, i) => (
            <Chip key={g.name} label={g.name} selected={i === group} onPress={() => setGroup(i)} />
          ))}
        </ScrollView>
      )}

      <ScrollView style={{ maxHeight: gridMax }} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.grid}>
        {results.map((e) => (
          <Pressable
            key={e}
            onPress={() => pick(e)}
            style={({ pressed }) => [styles.cell, {
              backgroundColor: e === value ? tint(color, 0.3, t.card) : pressed ? t.cardAlt : 'transparent',
            }]}
          >
            <Text style={{ fontSize: 30 }}>{e}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingLeft: 8, paddingRight: 14 },
  current: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 4 },
  cell: { width: '15.5%', aspectRatio: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
