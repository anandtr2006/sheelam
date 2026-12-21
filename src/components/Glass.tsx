// Liquid glass pieces: the soft aurora behind every screen, the sheen on glass
// surfaces and the floating glass tab bar.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { FONTS, glass, useTheme } from '../lib/theme';

const BAR_HEIGHT = 64;
const BAR_GAP = 12;

/** Space a tab screen should leave at the bottom so content clears the floating bar. */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  return BAR_HEIGHT + BAR_GAP + Math.max(insets.bottom, 8);
}

/**
 * Soft glowing colour fields behind the content. Glass surfaces are see-through,
 * so this is what gives them their colour and depth. `calm` keeps the top plain
 * for screens with a solid header.
 */
export function Backdrop({ calm = false }: { calm?: boolean }) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const blobs = calm
    ? [
        { cx: 0.95, cy: 0.42, rx: 0.75, ry: 0.3 },
        { cx: 0.05, cy: 0.78, rx: 0.7, ry: 0.28 },
        { cx: 0.85, cy: 1.0, rx: 0.6, ry: 0.22 },
        { cx: 0.1, cy: 0.3, rx: 0.4, ry: 0.15 },
      ]
    : [
        { cx: 0.92, cy: 0.04, rx: 0.85, ry: 0.32 },
        { cx: 0.0, cy: 0.36, rx: 0.6, ry: 0.24 },
        { cx: 1.0, cy: 0.7, rx: 0.65, ry: 0.26 },
        { cx: 0.15, cy: 1.0, rx: 0.75, ry: 0.26 },
      ];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]}>
      <Svg width={width} height={height}>
        <Defs>
          {t.aurora.map((c, i) => (
            <RadialGradient key={i} id={`a${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={c} stopOpacity={t.auroraAlpha[i]} />
              <Stop offset="0.55" stopColor={c} stopOpacity={t.auroraAlpha[i] * 0.35} />
              <Stop offset="1" stopColor={c} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {blobs.map((b, i) => (
          <Ellipse key={i} cx={b.cx * width} cy={b.cy * height} rx={b.rx * width} ry={b.ry * height} fill={`url(#a${i})`} />
        ))}
      </Svg>
    </View>
  );
}

/**
 * The light catching the top of a glass surface. Place it as the first child of
 * a glass view and give it the same corner radius.
 */
export function Sheen({ radius, strength = 1 }: { radius: number; strength?: number }) {
  const t = useTheme();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[t.sheen, 'rgba(255,255,255,0)']}
      locations={[0, 0.6]}
      style={[StyleSheet.absoluteFill, { borderRadius: radius, opacity: strength }]}
    />
  );
}

/** Floating glass tab bar with a liquid lens that glides to the selected tab. */
export function GlassTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(state.index)).current;
  const squish = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(x, { toValue: state.index, useNativeDriver: true, damping: 16, stiffness: 180, mass: 0.9 }),
      Animated.sequence([
        Animated.timing(squish, { toValue: 1.12, duration: 120, useNativeDriver: true }),
        Animated.spring(squish, { toValue: 1, useNativeDriver: true, damping: 9, stiffness: 220 }),
      ]),
    ]).start();
  }, [state.index, x, squish]);

  const count = state.routes.length;
  const slot = width / count;
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width - 12);

  return (
    <View pointerEvents="box-none" style={[styles.barWrap, { bottom: Math.max(insets.bottom, 8) }]}>
      <View onLayout={onLayout} style={[styles.bar, glass(t), { backgroundColor: t.bar }]}>
        <Sheen radius={BAR_HEIGHT / 2} />
        {width > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[styles.lens, glass(t, true), {
              width: slot,
              boxShadow: 'none',
              transform: [
                { translateX: x.interpolate({ inputRange: [0, Math.max(1, count - 1)], outputRange: [0, slot * Math.max(1, count - 1)] }) },
                { scaleX: squish },
              ],
            }]}
          >
            <Sheen radius={(BAR_HEIGHT - 12) / 2} />
          </Animated.View>
        )}
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = index === state.index;
          const color = focused ? t.accent : t.muted;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              Haptics.selectionAsync().catch(() => undefined);
              navigateToTab(route.key);
            }
          };
          const icon = options.tabBarIcon?.({ focused, color, size: 22 });
          return (
            <Pressable
              key={route.key}
              role="tab"
              aria-selected={focused}
              accessibilityLabel={options.title}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              style={styles.tab}
            >
              {icon ?? <Ionicons name="ellipse" size={22} color={color} />}
              <Text style={[styles.label, { color }]}>{options.title ?? route.name}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 28 },
  bar: { flexDirection: 'row', width: '100%', maxWidth: 420, height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, padding: 6 },
  lens: { position: 'absolute', top: 6, left: 6, height: BAR_HEIGHT - 12, borderRadius: (BAR_HEIGHT - 12) / 2 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  label: { fontFamily: FONTS.bold, fontSize: 11, lineHeight: 15 },
});
