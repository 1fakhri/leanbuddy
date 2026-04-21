import { posthog } from '@/monitoring/posthog'
import { supabase } from '../supabase'
import { signInWithApple as appleImpl } from './apple'
import { signInWithGoogle as googleImpl } from './google'

export async function signInWithApple() {
  const res = await appleImpl()
  if (res.ok) posthog?.capture('sign_in_succeeded', { provider: 'apple' })
  return res
}

export async function signInWithGoogle() {
  const res = await googleImpl()
  if (res.ok) posthog?.capture('sign_in_succeeded', { provider: 'google' })
  return res
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
  posthog?.capture('sign_out')
}
