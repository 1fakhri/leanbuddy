import '../global.css'
import { PostHogProvider, initPostHog } from '@/monitoring/posthog'
import { Sentry, initSentry } from '@/monitoring/sentry'
import { Slot } from 'expo-router'

initSentry()
const phClient = initPostHog()

function RootLayout() {
  const tree = <Slot />
  if (!phClient) return tree
  return <PostHogProvider client={phClient}>{tree}</PostHogProvider>
}

export default Sentry.wrap(RootLayout)
