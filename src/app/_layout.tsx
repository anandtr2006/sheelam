import React, { useEffect } from 'react';
import { AppState as RNAppState, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { hydrate, useAppState, useLoaded } from '../lib/store';
import { handleAction, readAction, setupNotifications } from '../lib/reminders';
import { FONTS, useTheme } from '../lib/theme';
import { UpdateDialog, useAutoUpdateCheck } from '../components/UpdatePrompt';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const t = useTheme();
  const loaded = useLoaded();
  const { settings } = useAppState();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  const ready = loaded && (fontsLoaded || !!fontError);
  useAutoUpdateCheck(ready && settings.autoUpdate);

  useEffect(() => {
    if (Platform.OS !== 'web') setupNotifications().catch(() => undefined);
    hydrate();
    // Back from the background: pick up check-ins made from notifications and roll over the day.
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s === 'active') hydrate();
    });
    if (Platform.OS === 'web') return () => sub.remove();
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
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(t.bg).catch(() => undefined);
  }, [t.bg]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.text,
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: FONTS.bold, fontSize: 18 },
          contentStyle: { backgroundColor: t.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="habit/new" options={{ title: 'New habit', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="habit/edit" options={{ title: 'Habit' }} />
        <Stack.Screen name="habit/[id]" options={{ title: '', headerTransparent: true, headerStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="habits" options={{ title: 'All habits' }} />
      </Stack>
      <UpdateDialog />
    </SafeAreaProvider>
  );
}
