import { Flex, Text } from "@chakra-ui/react"
import { redirect } from "next/navigation"
import { Suspense, type ReactNode } from "react"
import { AppShell } from "@/components/layout/app-shell"
import { QueryProvider } from "@/components/query-provider"
import { getCurrentUser } from "@/server/auth/session"

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignedInShell>{children}</SignedInShell>
    </Suspense>
  )
}

async function SignedInShell({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  if (!user) {
    redirect("/login")
  }

  return (
    <QueryProvider>
      <AppShell user={user}>{children}</AppShell>
    </QueryProvider>
  )
}

function SignInFallback() {
  return (
    <Flex minH="100dvh" align="center" justify="center">
      <Text color="fg.muted">Loading</Text>
    </Flex>
  )
}
