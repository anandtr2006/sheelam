import React, { useEffect, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { actions, getState, useAppState } from '../../lib/store';
import { parseBackup } from '../../lib/habits';
import { formatTime, today } from '../../lib/dates';
import { askPermission, CHANNEL_ID, hasPermission, syncReminders } from '../../lib/reminders';
import { currentVersion } from '../../lib/updater';
import { useTheme } from '../../lib/theme';
import { openUpdateDialog, runUpdateCheck, useUpdateStatus } from '../../components/UpdatePrompt';
import { Card, Chip, Divider, Field, Row, SectionHeader, ToggleRow, Txt } from '../../components/ui';
import { useTabBarSpace } from '../../components/Glass';

export default function SettingsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useTabBarSpace();
  const { settings, habits } = useAppState();
  const update = useUpdateStatus();
  const [notif, setNotif] = useState<boolean | null>(null);
  const [name, setName] = useState(settings.name ?? '');

  useEffect(() => {
    hasPermission().then(setNotif).catch(() => setNotif(false));
  }, []);

  const pickNudgeTime = () => {
    if (Platform.OS !== 'android') return;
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
    update.kind === 'none' ? 'You’re on the latest version' :
    update.kind === 'available' ? `Version ${update.info.version} is ready to install` :
    update.kind === 'downloading' ? (update.received === 0 ? 'Connecting…' : `Downloading… ${Math.round(update.progress * 100)}%`) :
    update.kind === 'error' ? `Couldn’t check: ${update.message}` : 'Tap to check now';

  const active = habits.filter((h) => !h.archived).length;

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 14, paddingBottom: barSpace + 24, gap: 10 }} keyboardShouldPersistTaps="handled">
      <Txt variant="display" style={{ marginBottom: 6 }}>Settings</Txt>

      <Card style={{ gap: 6 }}>
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          onEndEditing={() => actions.updateSettings({ name: name.trim() || undefined })}
          placeholder="For the greeting on Today"
          maxLength={30}
        />
      </Card>

      <SectionHeader title="Appearance" />
      <Card style={{ gap: 14 }}>
        <View style={{ gap: 8 }}>
          <Txt variant="caption">Theme</Txt>
          <View style={styles.chips}>
            <Chip icon="phone-portrait-outline" label="Auto" selected={settings.theme === 'system'} onPress={() => actions.updateSettings({ theme: 'system' })} />
            <Chip icon="sunny-outline" label="Light" selected={settings.theme === 'light'} onPress={() => actions.updateSettings({ theme: 'light' })} />
            <Chip icon="moon-outline" label="Dark" selected={settings.theme === 'dark'} onPress={() => actions.updateSettings({ theme: 'dark' })} />
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Txt variant="caption">Week starts on</Txt>
          <View style={styles.chips}>
            <Chip label="Monday" selected={settings.weekStart === 1} onPress={() => actions.updateSettings({ weekStart: 1 })} />
            <Chip label="Sunday" selected={settings.weekStart === 0} onPress={() => actions.updateSettings({ weekStart: 0 })} />
          </View>
        </View>
      </Card>

      <SectionHeader title="Habits" />
      <Card style={{ paddingVertical: 6 }}>
        <Row icon="list" iconColor="#2DD4BF" title="All habits" subtitle={`${active} active · reorder, archive`} onPress={() => router.push('/habits')} chevron />
      </Card>

      <SectionHeader title="Reminders" />
      <Card style={{ paddingVertical: 6 }}>
        {notif === false ? (
          <Row
            icon="notifications-off"
            iconColor={t.danger}
            title="Notifications are off"
            subtitle="Tap to turn them on"
            chevron
            onPress={async () => {
              const ok = await askPermission();
              setNotif(ok);
              if (ok) syncReminders(getState());
              else Linking.openSettings();
            }}
          />
        ) : (
          <Row icon="notifications" iconColor={t.accent} title="Notifications are on" subtitle="Send a test notification" onPress={testNotification} chevron />
        )}
        <Divider />
        <Row
          icon="moon"
          iconColor="#A78BFA"
          title="Evening nudge"
          subtitle="For habits still open at this time"
          onPress={pickNudgeTime}
          right={<Txt variant="bodyBold" color={t.accent}>{formatTime(settings.nudgeTime)}</Txt>}
        />
        <Divider />
        <ToggleRow icon="lock-closed" iconColor="#F5B40A" title="Progress on lock screen" subtitle="A silent notification: today’s % done" value={!!settings.lockProgress}
          onChange={async (v: boolean) => { if (v && !(await askPermission())) return; actions.updateSettings({ lockProgress: v }); }} />
      </Card>
      <Txt variant="caption" color={t.faint} style={{ paddingHorizontal: 6 }}>
        If reminders arrive late, allow Sheelam to ignore battery optimisation in Android settings.
      </Txt>

      <SectionHeader title="Your data" />
      <Card style={{ paddingVertical: 6 }}>
        <Row icon="cloud-upload" iconColor="#38BDF8" title="Back up" subtitle="Save a file to Drive, email or your phone" onPress={exportBackup} chevron />
        <Divider />
        <Row icon="cloud-download" iconColor="#5CD67B" title="Restore" subtitle="Replaces what’s on this phone" onPress={importBackup} chevron />
      </Card>
      <Txt variant="caption" color={t.faint} style={{ paddingHorizontal: 6 }}>Everything stays on your phone. No account, no tracking.</Txt>

      <SectionHeader title="Updates" />
      <Card style={{ paddingVertical: 6 }}>
        <ToggleRow icon="sync" iconColor="#FF8A4C" title="Automatic updates" subtitle="Check for a new version on launch" value={settings.autoUpdate}
          onChange={(v: boolean) => actions.updateSettings({ autoUpdate: v })} />
        <Divider />
        <Row
          icon="sparkles"
          iconColor={t.accent}
          title={`Sheelam ${currentVersion()}`}
          subtitle={updateLabel}
          chevron
          onPress={() => (update.kind === 'available' ? openUpdateDialog() : runUpdateCheck(true))}
        />
      </Card>
      <Txt variant="caption" color={t.faint} style={{ textAlign: 'center', marginTop: 14 }}>ശീലം · made with care</Txt>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
