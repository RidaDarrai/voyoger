// npm installs these for Expo Router's drawer, which voyoger doesn't use.
// Their native code doesn't build on Windows, so keep it out of the Android app.
const unused = { platforms: { android: null } };

module.exports = {
  dependencies: {
    'react-native-gesture-handler': unused,
    'react-native-reanimated': unused,
    'react-native-worklets': unused,
  },
};
