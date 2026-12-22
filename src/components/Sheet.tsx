// A bottom sheet in its own window that stays above the on-screen keyboard.
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../lib/theme';
import { useKeyboardHeight } from '../lib/useKeyboardHeight';
import { Sheen } from './Glass';

/** Keyboard space a sheet still has to make room for (0 when Android already resized the window). */
export function useKeyboardGap(): { gap: number; onLayout: (h: number) => void } {
  const keyboard = useKeyboardHeight();
  const [full, setFull] = useState(0);
  const [now, setNow] = useState(0);
  const onLayout = (h: number) => {
    setNow(h);
    setFull((f) => Math.max(f, h));
  };
  const resizedBy = full > 0 && now > 0 ? full - now : 0;
  return { gap: Math.max(0, keyboard - resizedBy), onLayout };
}

export function Sheet({ children, onClose, style }: { children: React.ReactNode; onClose: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { gap, onLayout } = useKeyboardGap();
  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root} onLayout={(e) => onLayout(e.nativeEvent.layout.height)}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[styles.sheet, {
            backgroundColor: t.sheet,
            borderColor: t.glassBorder,
            paddingBottom: (gap > 0 ? gap + 12 : Math.max(insets.bottom, 12) + 22),
          }, style]}
        >
          <Sheen radius={30} strength={0.7} />
          <View style={[styles.handle, { backgroundColor: t.empty }]} />
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' },
  // One border colour on purpose: Android can draw rounded views with mixed border colours see-through.
  sheet: { borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: 1, borderBottomWidth: 0, padding: 20, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, marginBottom: 14 },
});
