import { Flex, Heading, Link, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"

export const metadata = {
  title: "Sign in",
}

export default function LoginPage() {
  return (
    <Flex minH="100dvh" align="center" justify="center" px="6">
      <Stack gap="3" w="full" maxW="sm">
        <Heading size="lg">Sign in</Heading>
        <Text color="fg.muted">
          Email and password sign-in will be added here.
        </Text>
        <Link asChild alignSelf="start">
          <NextLink href="/">Back to overview</NextLink>
        </Link>
      </Stack>
    </Flex>
  )
}
