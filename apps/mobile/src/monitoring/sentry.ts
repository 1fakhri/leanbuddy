import { env } from '@/lib/env'
import * as Sentry from '@sentry/react-native'

export function initSentry(): void {
  if (!env.SENTRY_DSN) {
    console.info('SENTRY_DSN not set, skipping Sentry init')
    return
  }
  Sentry.init({
    dsn: env.SENTRY_DSN,
    enableAutoSessionTracking: true,
    tracesSampleRate: 0.1,
  })
}

export { Sentry }
