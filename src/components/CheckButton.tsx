// The round check-in button: a progress ring that fills, pops and turns solid when done.
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ProgressRing } from './ProgressRing';
import { FONTS, tint, useTheme } from '../lib/theme';

interface Props {
  color: string;
  progress: number; // 0…1
  done: boolean;
  skipped?: boolean;
  label?: string; // shown inside while in progress, e.g. "3/8"
  size?: number;
  onPress: () => void;
  onLongPress?: () => void;
}

export function CheckButton({ color, progress, done, skipped, label, size = 48, onPress, onLongPress }: Props) {
  const t = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const fill = useRef(new Animated.Value(done ? 1 : 0)).current;
  const first = useRef(true);

  useEffect(() => {
    Animated.timing(fill, { toValue: done ? 1 : 0, duration: 180, useNativeDriver: true }).start();
    if (first.current) {
      first.current = false;
      return;
    }
    if (done) {
      scale.setValue(0.82);
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true }).start();
    }
  }, [done, fill, scale]);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      hitSlop={10}
      onPressIn={() => Animated.spring(scale, { toValue: 0.9, useNativeDriver: true, speed: 40 }).start()}
      onPressOut={() => Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }).start()}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <ProgressRing size={size} stroke={3.5} progress={done ? 1 : progress} color={color} track={tint(color, t.dark ? 0.28 : 0.22, t.card)}>
          <Animated.View
            style={{
              position: 'absolute', width: size - 10, height: size - 10, borderRadius: (size - 10) / 2,
              backgroundColor: color, opacity: fill, transform: [{ scale: fill.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
            }}
          />
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            {done ? (
              <Ionicons name="checkmark" size={size * 0.5} color="#fff" />
            ) : skipped ? (
              <Ionicons name="pause" size={size * 0.36} color={t.faint} />
            ) : label ? (
              <Text style={{ color: t.text, fontFamily: FONTS.bold, fontSize: label.length > 4 ? 10 : 12 }}>{label}</Text>
            ) : null}
          </View>
        </ProgressRing>
      </Animated.View>
    </Pressable>
  );
}
