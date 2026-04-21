import '../global.css'
import { Sentry, initSentry } from '@/monitoring/sentry'
import { Slot } from 'expo-router'

initSentry()

function RootLayout() {
  return <Slot />
}

export default Sentry.wrap(RootLayout)
