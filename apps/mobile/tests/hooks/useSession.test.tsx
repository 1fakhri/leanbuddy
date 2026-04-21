import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGetSession = vi.fn()
const mockOnAuthStateChange = vi.fn()
let authStateCallback: ((event: string, session: unknown) => void) | null = null

vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
        authStateCallback = cb
        mockOnAuthStateChange(cb)
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      },
    },
  },
}))

describe('useSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authStateCallback = null
  })

  it('returns loading=true initially', async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: null })
    const { useSession } = await import('../../src/hooks/useSession')
    const { result } = renderHook(() => useSession())
    expect(result.current.loading).toBe(true)
    expect(result.current.session).toBe(null)
  })

  it('returns session after getSession resolves', async () => {
    const fakeSession = { user: { id: 'u1' } } as never
    mockGetSession.mockResolvedValueOnce({ data: { session: fakeSession }, error: null })
    const { useSession } = await import('../../src/hooks/useSession')
    const { result } = renderHook(() => useSession())
    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })
    expect(result.current.session).toEqual(fakeSession)
  })

  it('updates session on auth state change events', async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: null }, error: null })
    const { useSession } = await import('../../src/hooks/useSession')
    const { result } = renderHook(() => useSession())
    await waitFor(() => expect(result.current.loading).toBe(false))

    const newSession = { user: { id: 'u2' } } as never
    authStateCallback?.('SIGNED_IN', newSession)
    await waitFor(() => {
      expect(result.current.session).toEqual(newSession)
    })
  })
})
