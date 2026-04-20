import type { ExpoConfig, ConfigContext } from 'expo/config'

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
    edgeToEdgeEnabled: true,
  },
  plugins: [
    'expo-router',
    // expo-apple-authentication — added in Phase 2 (auth)
    // '@react-native-google-signin/google-signin' — added in Phase 2 (auth)
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: { origin: false },
    eas: { projectId: 'PLACEHOLDER_AT_EAS_INIT' },
  },
})
