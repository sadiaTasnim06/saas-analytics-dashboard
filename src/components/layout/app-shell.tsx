"use client"

import { Box, Flex, Link } from "@chakra-ui/react"
import type { ReactNode } from "react"
import type { CurrentUser } from "@/features/auth/types"
import { Sidebar } from "@/components/layout/sidebar"
import { TopBar } from "@/components/layout/top-bar"

export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return (
    <Flex minH="100dvh">
      <Link
        href="#main-content"
        position="absolute"
        top="2"
        left="2"
        zIndex={2000}
        bg="bg.panel"
        px="3"
        py="2"
        rounded="l2"
        borderWidth="1px"
        transform="translateY(-150%)"
        _focusVisible={{ transform: "translateY(0)" }}
      >
        Skip to content
      </Link>
      <Sidebar />
      <Flex direction="column" flex="1" minW="0">
        <TopBar user={user} />
        <Box asChild flex="1" px={{ base: "4", md: "6" }} py="6">
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
        </Box>
      </Flex>
    </Flex>
  )
}
