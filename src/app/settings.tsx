import React, { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { actions, getState, useAppState } from '../lib/store';
import { parseBackup } from '../lib/habits';
import { formatTime, today } from '../lib/dates';
import { askPermission, CHANNEL_ID, hasPermission, syncReminders } from '../lib/reminders';
import { currentVersion } from '../lib/updater';
import { useTheme } from '../lib/theme';
import { openUpdateDialog, runUpdateCheck, useUpdateStatus } from '../components/UpdatePrompt';
import { Card, Chip, Row, SectionTitle, ToggleRow } from '../components/ui';

export default function SettingsScreen() {
  const t = useTheme();
  const { settings, habits } = useAppState();
  const update = useUpdateStatus();
  const [notif, setNotif] = useState<boolean | null>(null);

  useEffect(() => {
    hasPermission().then(setNotif).catch(() => setNotif(false));
  }, []);

  const pickNudgeTime = () => {
    const [h, m] = settings.nudgeTime.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    DateTimePickerAndroid.open({
      value: d,
      mode: 'time',
      onValueChange: (_e, date) => actions.updateSettings({
        nudgeTime: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
      }),
    });
  };

  const exportBackup = async () => {
    try {
      const file = new File(Paths.cache, `sheelam-backup-${today()}.json`);
      if (file.exists) file.delete();
      file.create();
      await file.write(JSON.stringify(getState(), null, 2));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your Sheelam backup' });
    } catch (e) {
      Alert.alert('Backup failed', (e as Error).message);
    }
  };

  const importBackup = async () => {
    try {
      const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
      if (picked.canceled) return;
      const next = parseBackup(JSON.parse(await picked.result.text()), today());
      Alert.alert('Restore backup?', `This replaces your ${habits.length} habit(s) with ${next.habits.length} from the backup.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Restore', style: 'destructive', onPress: () => actions.replaceAll(next) },
      ]);
    } catch (e) {
      Alert.alert('Could not restore', (e as Error).message);
    }
  };

  const testNotification = async () => {
    if (!(await askPermission())) return Alert.alert('Notifications are off', 'Turn them on in Android settings to get reminders.');
    await Notifications.scheduleNotificationAsync({
      content: { title: '🔔 Reminders work', body: 'This is how Sheelam will nudge you.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL_ID },
    });
  };

  const updateLabel =
    update.kind === 'checking' ? 'Checking…' :
    update.kind === 'none' ? "You're on the latest version" :
    update.kind === 'available' ? `Version ${update.info.version} is available` :
    update.kind === 'downloading' ? `Downloading… ${Math.round(update.progress * 100)}%` :
    update.kind === 'error' ? `Couldn't check: ${update.message}` : 'Tap to check now';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 48 }}>
      <SectionTitle>Look</SectionTitle>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['system', 'light', 'dark'] as const).map((m) => (
            <Chip key={m} label={m === 'system' ? 'Auto' : m === 'light' ? 'Light' : 'Dark'} selected={settings.theme === m} onPress={() => actions.updateSettings({ theme: m })} />
          ))}
        </View>
        <Text style={{ color: t.muted }}>Week starts on</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Monday" selected={settings.weekStart === 1} onPress={() => actions.updateSettings({ weekStart: 1 })} />
          <Chip label="Sunday" selected={settings.weekStart === 0} onPress={() => actions.updateSettings({ weekStart: 0 })} />
        </View>
      </Card>

      <SectionTitle>Reminders</SectionTitle>
      <Card>
        {notif === false ? (
          <Row
            title="Notifications are off"
            subtitle="Tap to turn them on"
            onPress={async () => {
              const ok = await askPermission();
              setNotif(ok);
              if (ok) syncReminders(getState());
              else Linking.openSettings();
            }}
          />
        ) : (
          <Row title="Notifications are on" subtitle="Send a test notification" onPress={testNotification} />
        )}
        <Row title="Evening nudge time" subtitle={`For habits still open at ${formatTime(settings.nudgeTime)}`} onPress={pickNudgeTime}
          right={<Text style={{ color: t.accent, fontWeight: '700' }}>{formatTime(settings.nudgeTime)}</Text>} />
        <Text style={{ color: t.muted, fontSize: 13, marginTop: 4 }}>
          Turn the nudge on or off per habit in its settings. If reminders arrive late, allow Sheelam to ignore battery optimisation in Android settings.
        </Text>
      </Card>

      <SectionTitle>Your data</SectionTitle>
      <Card>
        <Row title="Back up habits" subtitle="Save a file to Drive, email or your phone" onPress={exportBackup} />
        <Row title="Restore from backup" subtitle="Replaces what's on this phone" onPress={importBackup} />
        <Text style={{ color: t.muted, fontSize: 13, marginTop: 4 }}>Everything stays on your phone. No account, no tracking.</Text>
      </Card>

      <SectionTitle>Updates</SectionTitle>
      <Card>
        <ToggleRow title="Check for updates automatically" subtitle="Looks for a new version when you open the app" value={settings.autoUpdate}
          onChange={(v) => actions.updateSettings({ autoUpdate: v })} />
        <Row
          title={`Sheelam ${currentVersion()}`}
          subtitle={updateLabel}
          onPress={() => (update.kind === 'available' ? openUpdateDialog() : runUpdateCheck(true))}
        />
      </Card>
    </ScrollView>
  );
}
