import { Heading, Stack, Text } from "@chakra-ui/react"

export function PlaceholderPage({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <Stack gap="2">
      <Heading size="lg">{title}</Heading>
      <Text color="fg.muted">{description}</Text>
    </Stack>
  )
}
