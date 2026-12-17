"use client"

import { Avatar, Button, HStack, Stack, Text } from "@chakra-ui/react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { roleLabel, type CurrentUser } from "@/features/auth/types"

export function UserSlot({ user }: { user: CurrentUser }) {
  const router = useRouter()
  const [isSigningOut, setIsSigningOut] = useState(false)

  async function signOut() {
    setIsSigningOut(true)
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/login")
    router.refresh()
  }

  return (
    <HStack gap="3">
      <Avatar.Root size="sm">
        <Avatar.Fallback name={user.name} />
      </Avatar.Root>
      <Stack gap="0" display={{ base: "none", md: "flex" }}>
        <Text fontSize="sm" fontWeight="medium" color="fg">
          {user.name}
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {roleLabel(user.role)}
        </Text>
      </Stack>
      <Button size="sm" variant="outline" loading={isSigningOut} onClick={() => void signOut()}>
        Sign out
      </Button>
    </HStack>
  )
}
