import * as AppleAuthentication from 'expo-apple-authentication'
import { Platform } from 'react-native'
import { supabase } from '../supabase'

export interface AppleSignInResult {
  ok: boolean
  error?: string
}

export async function signInWithApple(): Promise<AppleSignInResult> {
  if (Platform.OS !== 'ios') {
    return { ok: false, error: 'Apple Sign-In only available on iOS' }
  }

  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    })

    if (!credential.identityToken) {
      return { ok: false, error: 'No identity token returned by Apple' }
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    })

    if (error) return { ok: false, error: error.message }

    // Insert public.users row (idempotent — onConflict ignored).
    // Email may be a relay address or null (Apple "Hide My Email").
    // Use the user from signInWithIdToken's response directly — no extra round-trip.
    const user = data.user
    if (user) {
      const isRelay = user.email?.includes('@privaterelay.appleid.com') ?? false
      const { error: profileError } = await supabase.from('users').upsert(
        {
          id: user.id,
          email: user.email ?? null,
          email_is_relay: isRelay,
          auth_provider: 'apple',
        },
        { onConflict: 'id' },
      )
      if (profileError) console.warn('users row upsert failed', profileError)
    }

    return { ok: true }
  } catch (e) {
    // Use the SDK's stable error code (ERR_REQUEST_CANCELED) instead of message
    // string-matching — message text varies across iOS versions ("canceled" vs "cancelled").
    if (
      e != null &&
      typeof e === 'object' &&
      'code' in e &&
      (e as { code: string }).code === 'ERR_REQUEST_CANCELED'
    ) {
      return { ok: false, error: 'User canceled' }
    }
    return { ok: false, error: e instanceof Error ? e.message : 'Unknown error' }
  }
}
