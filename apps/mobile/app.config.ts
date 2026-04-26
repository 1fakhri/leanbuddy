import type { ConfigContext, ExpoConfig } from 'expo/config'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'LeanBuddy',
  slug: 'leanbuddy',
  owner: 'leanbuddy',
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
    'expo-apple-authentication',
    [
      '@react-native-google-signin/google-signin',
      {
        // Replace with reverse-DNS iOS Client ID from Google Cloud Console.
        // E.g., if iOS Client ID is "123-abc.apps.googleusercontent.com",
        // this is "com.googleusercontent.apps.123-abc".
        iosUrlScheme: 'com.googleusercontent.apps.PLACEHOLDER',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: { origin: false },
    eas: { projectId: 'ea45349f-732e-4413-8a45-32f1ded919b3' },
  },
})
