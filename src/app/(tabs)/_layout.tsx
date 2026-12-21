import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../lib/theme';
import { Backdrop, GlassTabBar } from '../../components/Glass';

export default function TabsLayout() {
  const t = useTheme();
  const icon = (on: React.ComponentProps<typeof Ionicons>['name'], off: React.ComponentProps<typeof Ionicons>['name']) =>
    ({ focused, color }: { focused: boolean; color: unknown }) => <Ionicons name={focused ? on : off} size={22} color={color as string} />;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Backdrop />
      <Tabs
        tabBar={(props) => <GlassTabBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' } }}
      >
        <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('today', 'today-outline') }} />
        <Tabs.Screen name="stats" options={{ title: 'Progress', tabBarIcon: icon('stats-chart', 'stats-chart-outline') }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings', 'settings-outline') }} />
      </Tabs>
    </View>
  );
}
