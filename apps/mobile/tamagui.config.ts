import { createTamagui } from 'tamagui'
import { defaultConfig } from '@tamagui/config/v4'

const customConfig = createTamagui({
  ...defaultConfig,
  themes: {
    ...defaultConfig.themes,
    // Brand-specific themes added here in Phase 2 alongside mascot palettes.
  },
  tokens: {
    ...defaultConfig.tokens,
    // Brand color tokens are scaffolded here; the full palette comes with mascot work in Phase 2.
    // Note: Tamagui v4 defaultConfig does not include a top-level color token bucket —
    // brand colors will be wired into themes in Phase 2.
  },
})

export type AppConfig = typeof customConfig
declare module 'tamagui' {
  // eslint-disable-next-line @typescript-eslint/no-empty-interface
  interface TamaguiCustomConfig extends AppConfig {}
}

export default customConfig
