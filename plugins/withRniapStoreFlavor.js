// Config plugin: tells Gradle to use the "play" flavor of react-native-iap.
// react-native-iap >=11 ships two product flavors (play, amazon) without
// a default. Without this, every Android build fails with:
//   "Could not resolve project :react-native-iap ... Cannot choose between
//    amazonReleaseRuntimeElements / playReleaseRuntimeElements".

const { withAppBuildGradle } = require('@expo/config-plugins');

const LINE = `missingDimensionStrategy 'store', 'play'`;

module.exports = function withRniapStoreFlavor(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') return mod;
    let contents = mod.modResults.contents;
    if (contents.includes(LINE)) return mod;

    // Inject inside the first defaultConfig { ... } block.
    contents = contents.replace(
      /defaultConfig\s*\{/,
      `defaultConfig {\n        ${LINE}`
    );
    mod.modResults.contents = contents;
    return mod;
  });
};
