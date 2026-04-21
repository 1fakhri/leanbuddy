export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 }
export const AppleAuthenticationButtonType = { SIGN_IN: 0 }
export const AppleAuthenticationButtonStyle = { BLACK: 0 }
export const signInAsync = async () => ({
  identityToken: 'mock-token',
  email: 'mock@example.com',
  fullName: { givenName: 'Mock' },
})
export const AppleAuthenticationButton = () => null
