import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    // Pre-Task-11 there are no test files; Vitest 2.x exits 1 by default
    // when no tests match. CI shouldn't fail on a clean repo with no tests.
    passWithNoTests: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Mock native-only modules so hooks that *import* them indirectly don't crash on load.
      // Hooks themselves are tested with @testing-library/react under happy-dom.
      'react-native': path.resolve(__dirname, './tests/mocks/react-native.ts'),
      'expo-apple-authentication': path.resolve(
        __dirname,
        './tests/mocks/expo-apple-authentication.ts',
      ),
      '@react-native-google-signin/google-signin': path.resolve(
        __dirname,
        './tests/mocks/google-signin.ts',
      ),
      '@react-native-async-storage/async-storage': path.resolve(
        __dirname,
        './tests/mocks/async-storage.ts',
      ),
    },
  },
})
