import React, { useEffect } from 'react';
import { ActivityIndicator, AppState as RNAppState, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { hydrate, useAppState, useLoaded } from '../lib/store';
import { handleAction, readAction, setupNotifications } from '../lib/reminders';
import { useTheme } from '../lib/theme';
import { UpdateDialog, useAutoUpdateCheck } from '../components/UpdatePrompt';

export default function RootLayout() {
  const t = useTheme();
  const loaded = useLoaded();
  const { settings } = useAppState();
  useAutoUpdateCheck(loaded && settings.autoUpdate);

  useEffect(() => {
    setupNotifications().catch(() => undefined);
    hydrate();
    // Back from the background: pick up check-ins made from notifications and roll over the day.
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s === 'active') hydrate();
    });
    // "Mark done" / "In 1 hour" tapped while the app is running.
    const resp = Notifications.addNotificationResponseReceivedListener(async (r) => {
      const a = readAction(r);
      if (a && a.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
        if (await handleAction(a)) await hydrate();
      }
    });
    return () => {
      sub.remove();
      resp.remove();
    };
  }, []);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.bg).catch(() => undefined);
  }, [t.bg]);

  return (
    <SafeAreaProvider>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      {!loaded ? (
        <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={t.accent} />
        </View>
      ) : (
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: t.bg },
            headerTintColor: t.text,
            headerShadowVisible: false,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: t.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="habit/new" options={{ title: 'New habit' }} />
          <Stack.Screen name="habit/edit" options={{ title: 'Habit' }} />
          <Stack.Screen name="habit/[id]" options={{ title: '' }} />
          <Stack.Screen name="habits" options={{ title: 'All habits' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
      )}
      <UpdateDialog />
    </SafeAreaProvider>
  );
}
