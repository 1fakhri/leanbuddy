import { env } from '@/lib/env'
import { PostHog, PostHogProvider } from 'posthog-react-native'

let client: PostHog | null = null

export function initPostHog(): PostHog | null {
  if (!env.POSTHOG_KEY) {
    console.info('POSTHOG_KEY not set, skipping PostHog init')
    return null
  }
  client = new PostHog(env.POSTHOG_KEY, {
    host: env.POSTHOG_HOST,
    captureAppLifecycleEvents: true,
  })
  return client
}

export { client as posthog, PostHogProvider }
