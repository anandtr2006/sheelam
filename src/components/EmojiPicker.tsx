// Pick a habit icon: search by word ("book", "cube"), type any emoji from the
// phone's keyboard, or tap one from the grouped list.
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EMOJI_GROUPS, firstEmoji } from '../lib/templates';
import { searchEmoji } from '../lib/emojiSearch';
import { LUCIDE_PICKS, isLucide, lucideIcon, searchLucide } from '../lib/icons';
import { HabitIcon, LUCIDE_NAMES, LucideGlyph, lucideExists } from './HabitIcon';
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
  const [tab, setTab] = useState<'emoji' | 'icons'>(isLucide(value) ? 'icons' : 'emoji');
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
  const emojiResults = searching ? searchEmoji(query) : tab === 'emoji' ? EMOJI_GROUPS[group].emojis : [];
  const iconResults = searching ? searchLucide(query, LUCIDE_NAMES, 36) : tab === 'icons' ? LUCIDE_PICKS.filter(lucideExists) : [];
  const nothing = searching && emojiResults.length === 0 && iconResults.length === 0;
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
          <HabitIcon icon={value} size={26} color={color} />
        </View>
        <TextInput
          value={query}
          onChangeText={onType}
          placeholder="Search: book, run, cube…"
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
          {nothing
            ? 'No match. Try another word, or tap the 😊 key on your keyboard and pick any emoji.'
            : `Matches for “${query.trim()}”`}
        </Txt>
      ) : (
        <>
          <View style={[styles.tabs, { backgroundColor: t.cardAlt }]}>
            {(['emoji', 'icons'] as const).map((k) => (
              <Pressable key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && { backgroundColor: t.sheet }]}>
                <Text style={{ color: tab === k ? t.text : t.muted, fontFamily: FONTS.bold, fontSize: 14 }}>
                  {k === 'emoji' ? 'Emoji' : 'Icons'}
                </Text>
              </Pressable>
            ))}
          </View>
          {tab === 'emoji' ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
              {EMOJI_GROUPS.map((g, i) => (
                <Chip key={g.name} label={g.name} selected={i === group} onPress={() => setGroup(i)} />
              ))}
            </ScrollView>
          ) : (
            <View style={{ height: 12 }} />
          )}
        </>
      )}

      <ScrollView style={{ maxHeight: gridMax }} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.grid}>
        {emojiResults.map((e) => (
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
        {iconResults.map((name) => {
          const id = lucideIcon(name);
          return (
            <Pressable
              key={id}
              onPress={() => pick(id)}
              accessibilityLabel={name}
              style={({ pressed }) => [styles.cell, {
                backgroundColor: id === value ? tint(color, 0.3, t.card) : pressed ? t.cardAlt : tint(color, 0.1, t.sheet),
              }]}
            >
              <LucideGlyph name={name} size={26} color={color} />
            </Pressable>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, paddingLeft: 8, paddingRight: 14 },
  current: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 4 },
  tabs: { flexDirection: 'row', borderRadius: 14, padding: 4, marginTop: 12 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 11 },
  cell: { width: '15.5%', aspectRatio: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
