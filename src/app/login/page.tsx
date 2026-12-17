import { Flex, Heading, Stack, Text } from "@chakra-ui/react"
import { LoginForm } from "@/features/auth/login-form"

export const metadata = {
  title: "Sign in",
}

export default function LoginPage() {
  return (
    <Flex minH="100dvh" align="center" justify="center" px="6">
      <Stack gap="6" w="full" maxW="sm">
        <Stack gap="1">
          <Heading size="lg">Sign in</Heading>
          <Text color="fg.muted">Use your Wealthflow account to open the dashboard.</Text>
        </Stack>
        <LoginForm />
      </Stack>
    </Flex>
  )
}
