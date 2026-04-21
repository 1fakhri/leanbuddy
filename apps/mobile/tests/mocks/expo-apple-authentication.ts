export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 }
export const AppleAuthenticationButtonType = { SIGN_IN: 0 }
export const AppleAuthenticationButtonStyle = { BLACK: 0 }
// Real signInAsync returns: identityToken, authorizationCode, user (opaque
// device-stable id), email, fullName, realUserStatus, state.
// Tests that exercise nonce flow should override this mock per-test.
export const signInAsync = async (_options?: { nonce?: string }) => ({
  identityToken: 'mock-identity-token',
  authorizationCode: 'mock-auth-code',
  user: 'mock-apple-user-id',
  email: 'mock@example.com',
  fullName: { givenName: 'Mock', familyName: 'User' },
  realUserStatus: 1,
  state: null,
})
export const AppleAuthenticationButton = () => null
