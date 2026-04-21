import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin'
import { env } from '../env'
import { supabase } from '../supabase'

let configured = false

function configure() {
  if (configured) return
  GoogleSignin.configure({
    webClientId: env.GOOGLE_WEB_CLIENT_ID,
    iosClientId: env.GOOGLE_IOS_CLIENT_ID,
  })
  configured = true
}

export interface GoogleSignInResult {
  ok: boolean
  error?: string
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  try {
    configure()
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
    const result = await GoogleSignin.signIn()

    if (result.type !== 'success') {
      return { ok: false, error: 'User canceled' }
    }
    const idToken = result.data.idToken
    if (!idToken) {
      return { ok: false, error: 'No idToken returned by Google' }
    }

    // Use the user from signInWithIdToken response directly — no extra round-trip
    // (same pattern as apple.ts after its review fix).
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    })
    if (error) return { ok: false, error: error.message }

    const user = data.user
    if (user) {
      const { error: profileError } = await supabase.from('users').upsert(
        {
          id: user.id,
          email: user.email ?? null,
          email_is_relay: false,
          auth_provider: 'google',
        },
        { onConflict: 'id' },
      )
      if (profileError) console.warn('users row upsert failed', profileError)
    }

    return { ok: true }
  } catch (e) {
    // Use the SDK's stable status code instead of message string-matching.
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) {
      return { ok: false, error: 'User canceled' }
    }
    return { ok: false, error: e instanceof Error ? e.message : 'Unknown error' }
  }
}
