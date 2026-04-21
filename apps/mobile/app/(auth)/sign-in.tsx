import { signInWithApple, signInWithGoogle } from '@/lib/auth'
import * as AppleAuthentication from 'expo-apple-authentication'
import { useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'

export default function SignIn() {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const handle = async (provider: 'apple' | 'google') => {
    setErr(null)
    setBusy(true)
    const fn = provider === 'apple' ? signInWithApple : signInWithGoogle
    const res = await fn()
    setBusy(false)
    if (!res.ok && res.error !== 'User canceled') setErr(res.error ?? 'Sign-in failed')
  }

  return (
    <View className="flex-1 justify-center gap-4 bg-brand-paper p-6">
      <Text className="text-3xl font-bold text-brand-ink">Sign in</Text>
      <Text className="text-base text-brand-ink/60">No password. We'll never spam you.</Text>
      {Platform.OS === 'ios' && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={8}
          style={{ height: 48 }}
          onPress={() => handle('apple')}
        />
      )}
      <Pressable
        disabled={busy}
        onPress={() => handle('google')}
        className="rounded-xl border border-brand-ink/20 bg-brand-paper px-6 py-3 active:opacity-80 disabled:opacity-50"
      >
        <Text className="text-center text-base font-semibold text-brand-ink">
          Continue with Google
        </Text>
      </Pressable>
      {err != null && <Text className="text-center text-sm text-red-600">{err}</Text>}
    </View>
  )
}
