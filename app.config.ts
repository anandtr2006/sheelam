import type { ExpoConfig } from 'expo/config';
import pkg from './package.json';

// The version comes from package.json; the release workflow sets it from the
// git tag. Android's versionCode is derived from it so every release is
// higher than the last, which Android requires to install an update.
const version = process.env.APP_VERSION ?? pkg.version;
const [major, minor, patch] = version.split('.').map((n: string) => parseInt(n, 10) || 0);
const versionCode = major * 10000 + minor * 100 + patch;

const config: ExpoConfig = {
  name: 'Sheelam',
  slug: 'sheelam',
  scheme: 'sheelam',
  version,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#0E0E14',
  platforms: ['android'],
  android: {
    package: 'com.anandtr2006.sheelam',
    versionCode,
    adaptiveIcon: {
      backgroundColor: '#7C5CFF',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    permissions: [
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.VIBRATE',
      // Lets the in-app updater hand a downloaded APK to Android's installer.
      'android.permission.REQUEST_INSTALL_PACKAGES',
    ],
    // Added by default templates but not needed by Sheelam.
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-sharing',
    '@react-native-community/datetimepicker',
    [
      'expo-notifications',
      { icon: './assets/notification-icon.png', color: '#7C5CFF' },
    ],
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: '#7C5CFF' },
    ],
    './plugins/withReleaseSigning',
  ],
  experiments: { typedRoutes: false },
  extra: {
    // Where the in-app updater looks for new releases.
    updateRepo: 'anandtr2006/sheelam',
  },
};

export default config;
