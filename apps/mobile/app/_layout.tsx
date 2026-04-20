import { TamaguiProvider } from 'tamagui'
import { Stack } from 'expo-router'
import { useColorScheme } from 'react-native'
import config from '../tamagui.config'

export default function RootLayout() {
  const colorScheme = useColorScheme()
  return (
    <TamaguiProvider config={config} defaultTheme={colorScheme === 'dark' ? 'dark' : 'light'}>
      <Stack screenOptions={{ headerShown: false }} />
    </TamaguiProvider>
  )
}
