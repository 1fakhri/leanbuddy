export const GoogleSignin = {
  configure: () => undefined,
  hasPlayServices: async () => true,
  signIn: async () => ({ type: 'success', data: { idToken: 'mock-id-token' } }),
}
export const statusCodes = { SIGN_IN_CANCELLED: 'cancelled' }
export const isErrorWithCode = (e: unknown): e is { code: string } =>
  typeof e === 'object' && e !== null && 'code' in e
