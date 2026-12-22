// Shared update state plus the banner and dialog that offer an update.
import React, { useEffect, useSyncExternalStore } from 'react';
import { AppState, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { checkForUpdate, downloadApk, downloadInBrowser, openInstaller, formatSize, type UpdateInfo } from '../lib/updater';
import { actions, getState } from '../lib/store';
import { FONTS, useTheme } from '../lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './ui';
import { Sheen } from './Glass';

type Status =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'none' }
  | { kind: 'available'; info: UpdateInfo }
  | { kind: 'downloading'; info: UpdateInfo; progress: number; received: number; slow: boolean }
  | { kind: 'ready'; info: UpdateInfo; file: string }
  | { kind: 'error'; message: string; info?: UpdateInfo };

let status: Status = { kind: 'idle' };
let dialogOpen = false;
const listeners = new Set<() => void>();
const setStatus = (s: Status) => { status = s; listeners.forEach((l) => l()); };
const setDialog = (open: boolean) => { dialogOpen = open; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useUpdateStatus() {
  return useSyncExternalStore(subscribe, () => status);
}

export async function runUpdateCheck(manual: boolean): Promise<void> {
  if (status.kind === 'checking' || status.kind === 'downloading') return;
  setStatus({ kind: 'checking' });
  try {
    const info = await checkForUpdate();
    actions.updateSettings({ lastUpdateCheck: Date.now() });
    if (!info) return setStatus({ kind: 'none' });
    setStatus({ kind: 'available', info });
    if (manual) setDialog(true);
  } catch (e) {
    setStatus(manual ? { kind: 'error', message: (e as Error).message } : { kind: 'idle' });
  }
}

export function openUpdateDialog() {
  setDialog(true);
}

async function install(info: UpdateInfo) {
  setStatus({ kind: 'downloading', info, progress: 0, received: 0, slow: false });
  try {
    const file = await downloadApk(info, (p) => setStatus({ kind: 'downloading', info, ...p }));
    setStatus({ kind: 'ready', info, file });
    // Android only lets an app open the installer while it is on screen.
    if (AppState.currentState !== 'active') {
      await new Promise<void>((resolve) => {
        const sub = AppState.addEventListener('change', (st) => { if (st === 'active') { sub.remove(); resolve(); } });
      });
      setDialog(true);
    }
    await openInstaller(file);
  } catch (e) {
    setStatus({ kind: 'error', message: (e as Error).message, info });
  }
}

const SIX_HOURS = 6 * 60 * 60 * 1000;

/** Quietly checks at launch (at most every six hours) when auto-update is on. */
export function useAutoUpdateCheck(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS !== 'android' || __DEV__) return;
    const last = getState().settings.lastUpdateCheck ?? 0;
    if (Date.now() - last < SIX_HOURS) return;
    const id = setTimeout(() => runUpdateCheck(false), 2500);
    return () => clearTimeout(id);
  }, [enabled]);
}

export function UpdateBanner() {
  const t = useTheme();
  const s = useUpdateStatus();
  const skipped = getState().settings.skippedVersion;
  if (s.kind !== 'available' || s.info.version === skipped) return null;
  return (
    <Pressable onPress={openUpdateDialog} style={[styles.banner, { backgroundColor: t.accent }]}>
      <Ionicons name="sparkles" size={22} color={t.onAccent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.onAccent, fontFamily: FONTS.heavy, fontSize: 15 }}>Sheelam {s.info.version} is ready</Text>
        <Text style={{ color: t.onAccent, opacity: 0.8, fontFamily: FONTS.regular, fontSize: 13 }}>Tap to see what’s new and update</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={t.onAccent} />
    </Pressable>
  );
}

export function UpdateDialog() {
  const t = useTheme();
  const s = useUpdateStatus();
  const open = useSyncExternalStore(subscribe, () => dialogOpen);
  const info = 'info' in s ? s.info : undefined;
  if (!open || !info) return null;
  const close = () => setDialog(false);
  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: t.sheet, borderColor: t.glassBorder }]}>
          <Sheen radius={28} strength={0.7} />
          <Text style={{ color: t.text, fontSize: 22, fontFamily: FONTS.heavy }}>Update to {info.version}</Text>
          <Text style={{ color: t.muted, marginBottom: 12, fontFamily: FONTS.regular }}>{formatSize(info.size)} · your habits stay as they are</Text>
          <ScrollView style={{ maxHeight: 260 }}>
            <Text style={{ color: t.text, lineHeight: 21, fontFamily: FONTS.regular }}>{info.notes || 'Improvements and fixes.'}</Text>
          </ScrollView>
          {s.kind === 'downloading' && (
            <View style={{ marginTop: 16 }}>
              <View style={[styles.bar, { backgroundColor: t.empty }]}>
                <View style={[styles.fill, { width: `${Math.round(s.progress * 100)}%`, backgroundColor: t.accent }]} />
              </View>
              <Text style={{ color: t.muted, marginTop: 6 }}>
                {s.received === 0
                  ? `Connecting…${info.size ? ` · ${formatSize(info.size)}` : ''}`
                  : `Downloading… ${Math.round(s.progress * 100)}%${info.size ? ` · ${formatSize(s.received)} of ${formatSize(info.size)}` : ''}`}
              </Text>
              <Text style={{ color: t.faint, marginTop: 2, fontSize: 12 }}>
                {s.slow ? 'This is taking a while. The browser link below may be quicker.' : 'Also shown in your notifications. You can leave this screen.'}
              </Text>
            </View>
          )}
          {s.kind === 'ready' && (
            <Text style={{ color: t.muted, marginTop: 16 }}>
              Android's installer should be open. If it asks, allow Sheelam to install apps, then tap Update.
            </Text>
          )}
          {s.kind === 'error' && <Text style={{ color: t.danger, marginTop: 16 }}>{s.message}</Text>}
          <View style={{ gap: 10, marginTop: 18 }}>
            {s.kind !== 'downloading' && (
              <Button
                title={s.kind === 'ready' ? 'Open installer again' : s.kind === 'error' ? 'Try again' : 'Update now'}
                icon={s.kind === 'error' ? 'refresh' : 'download'}
                onPress={() => (s.kind === 'ready' ? openInstaller(s.file).catch(() => install(info)) : install(info))}
              />
            )}
            {(s.kind === 'error' || s.kind === 'downloading') && (
              <Button
                title="Download in browser instead"
                kind="secondary"
                icon="open-outline"
                onPress={() => downloadInBrowser(info).catch(() => undefined)}
              />
            )}
            {s.kind === 'error' && (
              <Text style={{ color: t.muted, fontSize: 13, lineHeight: 18, fontFamily: FONTS.regular }}>
                After the browser finishes, tap the downloaded file and choose Update. Your habits stay as they are.
              </Text>
            )}
            <Button
              title="Not now"
              kind="ghost"
              onPress={close}
            />
            {s.kind === 'available' && (
              <Pressable onPress={() => { actions.updateSettings({ skippedVersion: info.version }); close(); }}>
                <Text style={{ color: t.muted, textAlign: 'center', padding: 6 }}>Skip this version</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  dialog: { borderRadius: 28, padding: 22, borderWidth: 1, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
