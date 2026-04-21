import { useSession } from '@/hooks/useSession'
import { signOut } from '@/lib/auth'
import { Sentry } from '@/monitoring/sentry'
import { Pressable, Text, View } from 'react-native'

export default function Home() {
  const { session } = useSession()
  const name = session?.user.user_metadata?.full_name ?? session?.user.email ?? 'friend'
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-brand-paper p-6">
      <Text className="text-3xl font-bold text-brand-ink">Welcome, {name}</Text>
      <Text className="text-center text-base text-brand-ink/60">
        Phase 0 done. Real app starts in Phase 1.
      </Text>
      <Pressable
        onPress={signOut}
        className="mt-6 rounded-xl bg-red-500 px-6 py-3 active:opacity-80"
      >
        <Text className="text-base font-semibold text-white">Sign out</Text>
      </Pressable>
      {__DEV__ && (
        <Pressable
          onPress={() => Sentry.captureException(new Error('LeanBuddy Phase 0 Sentry test'))}
          className="mt-2 rounded-xl bg-orange-500 px-6 py-3 active:opacity-80"
        >
          <Text className="text-base font-semibold text-white">Trigger test error (dev only)</Text>
        </Pressable>
      )}
    </View>
  )
}
