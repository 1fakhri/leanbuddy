export const GoogleSignin = {
  configure: () => undefined,
  hasPlayServices: async () => true,
  signIn: async () => ({ type: 'success', data: { idToken: 'mock-id-token' } }),
}
export const statusCodes = {
  SIGN_IN_CANCELLED: 'cancelled',
  IN_PROGRESS: 'in_progress',
  PLAY_SERVICES_NOT_AVAILABLE: 'play_services_not_available',
  SIGN_IN_REQUIRED: 'sign_in_required',
}
export const isErrorWithCode = (e: unknown): e is { code: string } =>
  typeof e === 'object' && e !== null && 'code' in e
