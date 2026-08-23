const { withAppBuildGradle } = require('expo/config-plugins');

// Ninja can't open paths over 260 characters on Windows. This makes CMake shorten them.
const cmake = `
    defaultConfig {
        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=250" } }
    }`;

module.exports = (config) =>
  withAppBuildGradle(config, (gradle) => {
    const { contents } = gradle.modResults;
    if (!contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      gradle.modResults.contents = contents.replace(/^android \{/m, `android {${cmake}`);
    }
    return gradle;
  });
