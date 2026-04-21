export { signInWithApple } from './apple'
export { signInWithGoogle } from './google'

import { supabase } from '../supabase'

export async function signOut(): Promise<void> {
  await supabase.auth.signOut()
}
