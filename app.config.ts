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
  // 'web' is only for the design preview (PREVIEW_WEB=1 npx expo export -p web).
  platforms: process.env.PREVIEW_WEB ? ['android', 'web'] : ['android'],
  web: { output: 'single' },
  android: {
    package: 'com.anandtr2006.sheelam',
    versionCode,
    adaptiveIcon: {
      backgroundColor: '#013A40',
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
      { icon: './assets/notification-icon.png', color: '#F5B40A' },
    ],
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 200, backgroundColor: '#013A40' },
    ],
    './plugins/withReleaseSigning',
    [
      'react-native-android-widget',
      {
        widgets: [
          {
            // Today's habits as rows with a circle per check-in; tap a circle to fill it.
            name: 'Today',
            label: 'Sheelam · Today',
            description: "Today's habits at a glance. Tap a circle to check in.",
            minWidth: '180dp',
            minHeight: '150dp',
            targetCellWidth: 4,
            targetCellHeight: 3,
            maxResizeWidth: '600dp',
            maxResizeHeight: '400dp',
            resizeMode: 'horizontal|vertical',
            previewImage: './assets/widget-preview.png',
            // Android's minimum; also moves the widget to the new day after midnight.
            updatePeriodMillis: 1800000,
          },
          {
            // Today's percentage in a ring. Small, so it also fits the lock screen.
            name: 'Progress',
            label: 'Sheelam · Progress',
            description: "Today's habits done, as a percentage.",
            minWidth: '57dp',
            minHeight: '57dp',
            targetCellWidth: 2,
            targetCellHeight: 1,
            maxResizeWidth: '400dp',
            maxResizeHeight: '200dp',
            resizeMode: 'horizontal|vertical',
            previewImage: './assets/widget-progress-preview.png',
            widgetCategory: 'home_screen|keyguard',
            updatePeriodMillis: 1800000,
          },
          {
            // A translucent pill for Samsung's lock screen widget row (and Android's lock screen).
            name: 'Lock',
            label: 'Sheelam · Today %',
            description: "Today's habits done, for the lock screen.",
            minWidth: '110dp',
            minHeight: '40dp',
            targetCellWidth: 2,
            targetCellHeight: 1,
            resizeMode: 'none',
            previewImage: './assets/widget-lock-preview.png',
            widgetCategory: 'keyguard',
            updatePeriodMillis: 1800000,
          },
        ],
      },
    ],
    ['./plugins/withSamsungLockWidget', { widget: 'Lock' }],
  ],
  experiments: { typedRoutes: false },
  extra: {
    // Where the in-app updater looks for new releases.
    updateRepo: 'anandtr2006/sheelam',
  },
};

export default config;
