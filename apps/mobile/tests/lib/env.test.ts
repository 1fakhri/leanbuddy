import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('env', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    // Prevent leftover mutations from leaking into other test files that
    // might transitively import env.ts later in the run.
    process.env.EXPO_PUBLIC_SUPABASE_URL = undefined
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = undefined
  })

  it('throws when EXPO_PUBLIC_SUPABASE_URL is missing', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = ''
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
    await expect(import('../../src/lib/env')).rejects.toThrow(/EXPO_PUBLIC_SUPABASE_URL/)
  })

  it('throws when EXPO_PUBLIC_SUPABASE_ANON_KEY is missing', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = ''
    await expect(import('../../src/lib/env')).rejects.toThrow(/EXPO_PUBLIC_SUPABASE_ANON_KEY/)
  })

  it('returns parsed env when all required vars are present', async () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
    const { env } = await import('../../src/lib/env')
    expect(env.SUPABASE_URL).toBe('https://example.supabase.co')
    expect(env.SUPABASE_ANON_KEY).toBe('anon-key')
  })
})
