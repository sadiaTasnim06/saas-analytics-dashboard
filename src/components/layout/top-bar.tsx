"use client"

import { Box, Button, Drawer, Flex } from "@chakra-ui/react"
import { useState } from "react"
import type { CurrentUser } from "@/features/auth/types"
import { NavLinks } from "@/components/layout/nav-links"
import { UserSlot } from "@/components/layout/user-slot"
import { ColorModeButton } from "@/theme/color-mode"

export function TopBar({ user }: { user: CurrentUser }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <Box asChild borderBottomWidth="1px" bg="bg" px={{ base: "4", md: "6" }} py="3">
      <header>
        <Flex align="center" gap="3">
          <Button
            display={{ base: "inline-flex", md: "none" }}
            variant="outline"
            size="sm"
            aria-expanded={isMenuOpen}
            aria-label="Open menu"
            onClick={() => setIsMenuOpen(true)}
          >
            Menu
          </Button>
          <Box flex="1" />
          <ColorModeButton />
          <UserSlot user={user} />
        </Flex>
        <Drawer.Root
          open={isMenuOpen}
          placement="start"
          onOpenChange={(details) => setIsMenuOpen(details.open)}
        >
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>Wealthflow</Drawer.Title>
              </Drawer.Header>
              <Drawer.Body>
                <NavLinks onNavigate={() => setIsMenuOpen(false)} />
              </Drawer.Body>
              <Drawer.Footer>
                <Drawer.ActionTrigger asChild>
                  <Button variant="outline">Close</Button>
                </Drawer.ActionTrigger>
              </Drawer.Footer>
            </Drawer.Content>
          </Drawer.Positioner>
        </Drawer.Root>
      </header>
    </Box>
  )
}
