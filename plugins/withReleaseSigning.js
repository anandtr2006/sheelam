// Signs release builds with the keystore given in environment variables
// (set by the release workflow from GitHub secrets). Without them, release
// builds fall back to the debug key so local builds still work.
//
// Every update must be signed with the same key, or Android refuses to
// install it over the existing app.
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING = `
        release {
            if (System.getenv("SHEELAM_KEYSTORE")) {
                storeFile file(System.getenv("SHEELAM_KEYSTORE"))
                storePassword System.getenv("SHEELAM_KEYSTORE_PASSWORD")
                keyAlias System.getenv("SHEELAM_KEY_ALIAS")
                keyPassword System.getenv("SHEELAM_KEY_PASSWORD")
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes('SHEELAM_KEYSTORE')) return cfg;
    src = src.replace(/signingConfigs\s*\{/, (m) => m + SIGNING);
    // In buildTypes.release, swap the debug signing config for ours.
    src = src.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
      '$1signingConfig System.getenv("SHEELAM_KEYSTORE") ? signingConfigs.release : signingConfigs.debug',
    );
    if (!src.includes('signingConfigs.release')) {
      throw new Error('withReleaseSigning: could not find the release build type in app/build.gradle');
    }
    cfg.modResults.contents = src;
    return cfg;
  });
};
