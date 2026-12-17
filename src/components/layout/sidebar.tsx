"use client"

import { Box, Link, Stack } from "@chakra-ui/react"
import NextLink from "next/link"
import { NavLinks } from "@/components/layout/nav-links"
import { sidebarWidth } from "@/components/layout/nav-items"

export function Sidebar() {
  return (
    <Box
      asChild
      display={{ base: "none", md: "block" }}
      w={sidebarWidth}
      flexShrink="0"
      borderRightWidth="1px"
      bg="bg.subtle"
    >
      <aside>
        <Stack px="3" py="4" gap="6">
          <Link
            asChild
            px="3"
            fontSize="lg"
            fontWeight="semibold"
            _hover={{ textDecoration: "none" }}
          >
            <NextLink href="/">Wealthflow</NextLink>
          </Link>
          <NavLinks />
        </Stack>
      </aside>
    </Box>
  )
}
