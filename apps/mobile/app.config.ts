import type { ConfigContext, ExpoConfig } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'LeanBuddy',
  slug: 'leanbuddy',
  version: '0.0.1',
  orientation: 'portrait',
  scheme: 'leanbuddy',
  newArchEnabled: true,
  ios: {
    bundleIdentifier: 'app.leanbuddy.mobile',
    supportsTablet: false,
    usesAppleSignIn: true,
  },
  android: {
    package: 'app.leanbuddy.mobile',
    // edgeToEdgeEnabled was added in Expo SDK 53; we're on SDK 52. Edge-to-edge
    // is enabled by default with newArchEnabled+SDK52 anyway. Re-add when SDK
    // bumps in a later phase if explicit config is needed.
  },
  plugins: [
    'expo-router',
    // 'expo-apple-authentication', // Task 13 — uncomment when expo-apple-authentication is installed
    // ['@react-native-google-signin/google-signin', { iosUrlScheme: 'com.googleusercontent.apps.PLACEHOLDER' }], // Task 14 — replace PLACEHOLDER with reverse-DNS iOS client ID, then uncomment
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: { origin: false },
    eas: { projectId: 'PLACEHOLDER_AT_EAS_INIT' },
  },
})
