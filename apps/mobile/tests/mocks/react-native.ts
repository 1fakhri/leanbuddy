// Minimal RN surface stub. Hooks under test don't render — they only need
// the module to resolve cleanly at import time.
export const Platform = {
  OS: 'ios',
  select: <T>(o: { ios?: T; android?: T; default?: T }) => o.ios ?? o.default,
}
export const useColorScheme = () => 'light' as const
