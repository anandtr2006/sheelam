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
import BlobUtil from 'react-native-blob-util';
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

export interface DownloadProgress {
  /** 0…1 */
  progress: number;
  /** Bytes received so far; 0 while still connecting. */
  received: number;
  /** True once nothing has arrived for a while (the dialog then points to the browser). */
  slow: boolean;
}

const APK_MIME = 'application/vnd.android.package-archive';

/**
 * Download the APK with Android's own DownloadManager; returns its path.
 *
 * The system download service is what Android's own apps use: it starts at
 * once, shows its progress in a notification, keeps going if Sheelam is put
 * away, and retries by itself on a flaky connection. (Two in-app download
 * APIs both sat at 0% on Anand's phone while the browser downloaded fine.)
 */
export async function downloadApk(info: UpdateInfo, onProgress: (p: DownloadProgress) => void): Promise<string> {
  if (Platform.OS !== 'android') throw new Error('Updates install on Android only');
  const fs = BlobUtil.fs;
  const dir = fs.dirs.DownloadDir;
  const path = `${dir}/Sheelam-${info.version}.apk`;

  // Tidy older downloads; reuse this version's file if it is already complete.
  try {
    for (const f of await fs.ls(dir, { stats: true })) {
      if (/^Sheelam-.*\.apk$/i.test(f.filename) && f.path !== path) await fs.unlink(f.path).catch(() => undefined);
    }
    if (await fs.exists(path)) {
      const st = await fs.stat(path);
      if (info.size > 0 && st.size === info.size) {
        onProgress({ progress: 1, received: st.size, slow: false });
        return path;
      }
      await fs.unlink(path).catch(() => undefined);
    }
  } catch {
    // The folder may not exist yet; the download creates it.
  }

  let received = 0;
  let slow = false;
  const started = Date.now();
  let lastChange = started;
  const report = () => onProgress({ progress: info.size > 0 ? Math.min(0.99, received / info.size) : 0, received, slow });
  report();
  const watch = setInterval(() => {
    const isSlow = Date.now() - lastChange > SLOW_MS;
    if (isSlow !== slow) { slow = isSlow; report(); }
  }, 1000);

  const task = BlobUtil.config({
    overwrite: true,
    addAndroidDownloads: {
      useDownloadManager: true,
      notification: true,
      title: `Sheelam ${info.version}`,
      description: 'Downloading the update',
      mime: APK_MIME,
      path,
    },
  }).fetch('GET', info.url);
  task.progress({ interval: 300 }, (bytes) => {
    if (bytes > received) { received = bytes; lastChange = Date.now(); slow = false; report(); }
  });

  let file: string;
  try {
    const res = await task;
    file = res.path() ?? path;
  } catch (e) {
    throw new Error(`Download failed: ${(e as Error).message}`);
  } finally {
    clearInterval(watch);
  }
  const st = await fs.stat(file).catch(() => null);
  if (!st || (info.size > 0 && st.size < info.size)) throw new Error('The download was incomplete. Please try again.');
  onProgress({ progress: 1, received: st.size, slow: false });
  return file;
}

/** Hand a downloaded APK to Android's installer. Needs Sheelam on screen. */
export async function openInstaller(file: string): Promise<void> {
  await BlobUtil.android.actionViewIntent(file, APK_MIME);
}

const SLOW_MS = 20_000;

/** Fallback: let the browser download the APK; tapping the finished download installs it. */
export async function downloadInBrowser(info: UpdateInfo): Promise<void> {
  await Linking.openURL(info.url);
}

export function formatSize(bytes: number): string {
  if (!bytes) return '';
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
