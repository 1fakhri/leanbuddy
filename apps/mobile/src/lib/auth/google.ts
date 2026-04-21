// Stub — real implementation lands in Task 14.
export interface GoogleSignInResult {
  ok: boolean
  error?: string
}
export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  return { ok: false, error: 'Google sign-in not yet implemented (Task 14)' }
}
