import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

export default function Welcome() {
  return (
    <View className="flex-1 items-center justify-center gap-4 bg-brand-paper p-6">
      <Text className="text-4xl font-bold text-brand-ink">LeanBuddy</Text>
      <Text className="text-center text-base text-brand-ink/60">
        Your AI buddy for losing weight without losing your mind.
      </Text>
      <Link href="/(auth)/sign-in" asChild>
        <Pressable className="mt-4 rounded-xl bg-brand-ink px-8 py-3 active:opacity-80">
          <Text className="text-base font-semibold text-brand-paper">Get started</Text>
        </Pressable>
      </Link>
    </View>
  )
}
