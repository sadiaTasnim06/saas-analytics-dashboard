"use client"

import { Avatar, HStack, Link, Stack, Text } from "@chakra-ui/react"
import NextLink from "next/link"

export function UserSlot() {
  return (
    <Link asChild _hover={{ textDecoration: "none" }}>
      <NextLink href="/login" aria-label="Sign in">
        <HStack gap="2">
          <Avatar.Root size="sm">
            <Avatar.Fallback name="Guest" />
          </Avatar.Root>
          <Stack gap="0" display={{ base: "none", md: "flex" }}>
            <Text fontSize="sm" fontWeight="medium" color="fg">
              Guest
            </Text>
            <Text fontSize="xs" color="fg.muted">
              Sign in
            </Text>
          </Stack>
        </HStack>
      </NextLink>
    </Link>
  )
}
