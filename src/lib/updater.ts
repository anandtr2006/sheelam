// Over-the-air updates without an app store.
//
// Each release of this repository on GitHub carries a signed APK. The app
// asks GitHub for the latest release, compares its tag with the installed
// version, downloads the APK and hands it to Android's package installer.
// Android keeps all habit data because the new APK is signed with the same
// key and uses the same package name.
import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import * as IntentLauncher from 'expo-intent-launcher';
import * as LegacyFS from 'expo-file-system/legacy';
import { isNewer } from './semver';
import { cleanNotes } from './releaseNotes';

export interface UpdateInfo {
  version: string;
  notes: string;
  /** The release's web page. */
  page: string;
  url: string;
  size: number;
  publishedAt: string;
}

const repo: string = (Constants.expoConfig?.extra?.updateRepo as string | undefined) ?? 'anandtr2006/sheelam';

export function currentVersion(): string {
  return Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '0.0.0';
}

/** The latest release, if it is newer than what's installed; otherwise null. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (res.status === 404) return null; // no releases yet
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const rel = await res.json();
  const tag: string = rel.tag_name ?? '';
  const apk = (rel.assets ?? []).find((a: { name: string }) => a.name.toLowerCase().endsWith('.apk'));
  if (!apk || !isNewer(tag, currentVersion())) return null;
  return {
    version: tag.replace(/^v/, ''),
    notes: cleanNotes(rel.body ?? ''),
    page: rel.html_url ?? '',
    url: apk.browser_download_url,
    size: apk.size ?? 0,
    publishedAt: rel.published_at ?? '',
  };
}

/**
 * Download the APK (reporting 0…1 progress) and open Android's installer.
 *
 * Uses the long-standing download API, watches the file on disk as well as
 * the progress events, and gives up with a clear error if nothing arrives for
 * a while, so the dialog can offer a browser download instead of hanging.
 */
export async function downloadAndInstall(info: UpdateInfo, onProgress: (p: number) => void): Promise<void> {
  if (Platform.OS !== 'android') throw new Error('Updates install on Android only');
  const dir = LegacyFS.cacheDirectory;
  if (!dir) throw new Error('No space to download the update');
  const uri = `${dir}sheelam-${info.version}.apk`;
  await LegacyFS.deleteAsync(uri, { idempotent: true });

  let received = 0;
  let lastChange = Date.now();
  const note = (bytes: number, total: number) => {
    if (bytes > received) {
      received = bytes;
      lastChange = Date.now();
    }
    const all = total > 0 ? total : info.size;
    if (all > 0) onProgress(Math.min(0.99, received / all));
  };

  const task = LegacyFS.createDownloadResumable(info.url, uri, {}, (p) =>
    note(p.totalBytesWritten, p.totalBytesExpectedToWrite),
  );

  // Progress from the file itself, in case events don't reach us, plus a stall check.
  let stalled = false;
  const watch = setInterval(async () => {
    try {
      const stat = await LegacyFS.getInfoAsync(uri);
      if (stat.exists && 'size' in stat) note(stat.size, info.size);
    } catch {
      // ignore: the file may not exist yet
    }
    if (Date.now() - lastChange > STALL_MS) {
      stalled = true;
      clearInterval(watch);
      task.cancelAsync().catch(() => undefined);
    }
  }, 700);

  let result: Awaited<ReturnType<typeof task.downloadAsync>>;
  try {
    result = await task.downloadAsync();
  } catch (e) {
    throw new Error(stalled ? STALL_MESSAGE : `Download failed: ${(e as Error).message}`);
  } finally {
    clearInterval(watch);
  }
  if (stalled || !result) throw new Error(STALL_MESSAGE);
  if (result.status < 200 || result.status >= 300) throw new Error(`Download failed (HTTP ${result.status})`);
  const stat = await LegacyFS.getInfoAsync(result.uri);
  if (!stat.exists || ('size' in stat && info.size > 0 && stat.size < info.size)) {
    throw new Error('The download was incomplete. Please try again.');
  }
  onProgress(1);
  const contentUri = await LegacyFS.getContentUriAsync(result.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
}

const STALL_MS = 30_000;
const STALL_MESSAGE = 'The download stopped. You can download it in your browser instead.';

/** Fallback: let the browser download the APK; tapping the finished download installs it. */
export async function downloadInBrowser(info: UpdateInfo): Promise<void> {
  await Linking.openURL(info.url);
}

export function formatSize(bytes: number): string {
  if (!bytes) return '';
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
