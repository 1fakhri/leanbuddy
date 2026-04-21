import { useSession } from '@/hooks/useSession'
import { Redirect, Stack } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'

export default function AuthLayout() {
  const { session, loading } = useSession()
  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-paper">
        <ActivityIndicator />
      </View>
    )
  }
  if (session) return <Redirect href="/(app)" />
  return <Stack screenOptions={{ headerShown: false }} />
}
