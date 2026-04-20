import { YStack, H2, Paragraph } from 'tamagui'

export default function Index() {
  return (
    // @ts-expect-error tamagui 2.0.0-rc children/filter type conflict — remove when upgrading to stable
    <YStack flex={1} items="center" justify="center" p="$4" gap="$3">
      <H2>LeanBuddy</H2>
      {/* tamagui 2.0.0-rc: string children type incompatible with TextStylePropsBase mapped type */
      // @ts-expect-error remove when upgrading to stable
      }<Paragraph theme="alt2">Phase 0 — foundation in progress</Paragraph>
    </YStack>
  )
}
