import { useSession } from '@/hooks/useSession'
import { Redirect } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'

export default function Index() {
  const { session, loading } = useSession()
  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-paper">
        <ActivityIndicator />
      </View>
    )
  }
  return session ? <Redirect href="/(app)" /> : <Redirect href="/(auth)/welcome" />
}
