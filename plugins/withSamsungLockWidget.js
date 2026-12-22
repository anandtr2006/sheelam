// Lets Samsung's One UI (7 and later) offer a widget in its own lock screen
// widget row, under the clock.
//
// One UI reads extra, Samsung-only attributes from the widget's provider XML
// (where it can appear, which sizes, colourful or monotone). They are not part
// of Android's widget API, so the app declares them as its own attributes and
// sets them on the provider. Runs after react-native-android-widget has
// written the provider files.
const fs = require('fs');
const path = require('path');
const { withFinalizedMod } = require('expo/config-plugins');

const ATTRS = `<?xml version="1.0" encoding="utf-8"?>
<!-- Samsung One UI widget attributes (lock screen / AOD placement). -->
<resources>
    <attr name="targetHost">
        <flag name="home" value="0x1" />
        <flag name="lockAndAod" value="0x2" />
    </attr>
    <attr name="widgetStyle">
        <flag name="colorful" value="0x1" />
        <flag name="monotone" value="0x2" />
    </attr>
    <attr name="lockWidgetSize">
        <flag name="tiny" value="0x1" />
        <flag name="small" value="0x2" />
    </attr>
    <attr name="monotoneWidgetSize">
        <flag name="tiny" value="0x1" />
        <flag name="small" value="0x2" />
    </attr>
    <attr name="initialLayoutSmall" format="reference" />
    <attr name="previewLayoutSmall" format="reference" />
    <attr name="monotoneInitialLayoutSmall" format="reference" />
    <attr name="monotonePreviewLayoutSmall" format="reference" />
    <declare-styleable name="SamsungAppWidgetProviderInfo">
        <attr name="targetHost" />
        <attr name="widgetStyle" />
        <attr name="lockWidgetSize" />
        <attr name="monotoneWidgetSize" />
        <attr name="initialLayoutSmall" />
        <attr name="previewLayoutSmall" />
        <attr name="monotoneInitialLayoutSmall" />
        <attr name="monotonePreviewLayoutSmall" />
    </declare-styleable>
</resources>
`;

// What the picker shows before the widget has drawn itself: a translucent pill.
const PREVIEW = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/sheelam_lock_pill"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="16dp"
    android:paddingEnd="12dp">
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:orientation="vertical">
        <TextView android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:text="Habits" android:textColor="#FFFFFFFF" android:textSize="12sp" />
        <TextView android:layout_width="wrap_content" android:layout_height="wrap_content"
            android:text="67% done" android:textColor="#FFFFFFFF" android:textSize="17sp" />
    </LinearLayout>
    <ImageView android:layout_width="34dp" android:layout_height="34dp"
        android:src="@drawable/sheelam_lock_ring" />
</LinearLayout>
`;

const PILL = `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#40000000" />
    <corners android:radius="22dp" />
</shape>
`;

const RING = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item><shape android:shape="ring" android:innerRadiusRatio="2.6" android:thicknessRatio="9" android:useLevel="false">
        <solid android:color="#55FFFFFF" /></shape></item>
</layer-list>
`;

module.exports = function withSamsungLockWidget(config, { widget }) {
  return withFinalizedMod(config, [
    'android',
    async (cfg) => {
      const res = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res');
      const write = (rel, text) => {
        fs.mkdirSync(path.dirname(path.join(res, rel)), { recursive: true });
        fs.writeFileSync(path.join(res, rel), text);
      };
      write('values/samsung_widget_attrs.xml', ATTRS);
      write('layout/sheelam_lock_preview.xml', PREVIEW);
      write('drawable/sheelam_lock_pill.xml', PILL);
      write('drawable/sheelam_lock_ring.xml', RING);

      const file = path.join(res, `xml/widgetprovider_${widget.toLowerCase()}.xml`);
      if (!fs.existsSync(file)) throw new Error(`withSamsungLockWidget: ${file} was not generated`);
      let xml = fs.readFileSync(file, 'utf8');
      if (!xml.includes('app:targetHost')) {
        xml = xml.replace(
          /<appwidget-provider([^>]*?)(\/?)>/,
          (_m, attrs, close) =>
            `<appwidget-provider${attrs.replace(/\s*$/, '')}
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:previewLayout="@layout/sheelam_lock_preview"
    app:targetHost="lockAndAod"
    app:widgetStyle="colorful|monotone"
    app:lockWidgetSize="small"
    app:monotoneWidgetSize="small"
    app:initialLayoutSmall="@layout/rn_widget"
    app:monotoneInitialLayoutSmall="@layout/rn_widget"
    app:previewLayoutSmall="@layout/sheelam_lock_preview"
    app:monotonePreviewLayoutSmall="@layout/sheelam_lock_preview"${close}>`,
        );
        fs.writeFileSync(file, xml);
      }
      return cfg;
    },
  ]);
};
