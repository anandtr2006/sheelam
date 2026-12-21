// Over-the-air updates without an app store.
//
// Each release of this repository on GitHub carries a signed APK. The app
// asks GitHub for the latest release, compares its tag with the installed
// version, downloads the APK and hands it to Android's package installer.
// Android keeps all habit data because the new APK is signed with the same
// key and uses the same package name.
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Application from 'expo-application';
import * as IntentLauncher from 'expo-intent-launcher';
import { File, Paths } from 'expo-file-system';
import { isNewer } from './semver';

export interface UpdateInfo {
  version: string;
  notes: string;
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
    notes: (rel.body ?? '').trim(),
    url: apk.browser_download_url,
    size: apk.size ?? 0,
    publishedAt: rel.published_at ?? '',
  };
}

/** Download the APK (reporting 0…1 progress) and open Android's installer. */
export async function downloadAndInstall(info: UpdateInfo, onProgress: (p: number) => void): Promise<void> {
  if (Platform.OS !== 'android') throw new Error('Updates install on Android only');
  const dest = new File(Paths.cache, `sheelam-${info.version}.apk`);
  if (dest.exists) dest.delete();
  const task = File.createDownloadTask(info.url, dest, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      const total = totalBytes > 0 ? totalBytes : info.size;
      if (total > 0) onProgress(Math.min(1, bytesWritten / total));
    },
  });
  const file = await task.downloadAsync();
  if (!file) throw new Error('The download was interrupted');
  onProgress(1);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  });
}

export function formatSize(bytes: number): string {
  if (!bytes) return '';
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
